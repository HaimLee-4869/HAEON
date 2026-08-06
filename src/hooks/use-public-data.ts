"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adaptPublicData } from "@/lib/public-data/dashboard-adapter";
import { DASHBOARD_PUBLIC_DATA_SERVICES, DashboardPublicDataError, getPublicData } from "@/lib/public-data/dashboard-service";
import type { PublicDataIssue, PublicDataLoadStatus, PublicDataSnapshot } from "@/lib/public-data/dashboard-types";
import type { NormalizedPublicDataResponse, PublicDataService } from "@/lib/public-data/types";

const CACHE_KEY = "haeon-safe:public-data:last-good:v1";

type CachedSnapshot = { savedAt: string; services: PublicDataSnapshot };

function readCache(): CachedSnapshot | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null");
    if (value === null || typeof value !== "object") return null;
    const candidate = value as { savedAt?: unknown; services?: unknown };
    return typeof candidate.savedAt === "string" && candidate.services !== null && typeof candidate.services === "object"
      ? candidate as CachedSnapshot : null;
  } catch { return null; }
}

function writeCache(services: PublicDataSnapshot): void {
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), services } satisfies CachedSnapshot)); } catch { /* storage unavailable */ }
}

export function usePublicData() {
  const [snapshot, setSnapshot] = useState<PublicDataSnapshot>({});
  const [status, setStatus] = useState<PublicDataLoadStatus>("loading");
  const [issues, setIssues] = useState<PublicDataIssue[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus((current) => current === "fresh" || current === "stale" ? "stale" : "loading");
    const cached = readCache();
    if (cached) { setSnapshot(cached.services); setUpdatedAt(cached.savedAt); }
    const results = await Promise.allSettled(DASHBOARD_PUBLIC_DATA_SERVICES.map(async (service) => [service, await getPublicData(service)] as const));
    const next: PublicDataSnapshot = { ...(cached?.services ?? {}) };
    const successful: Array<readonly [PublicDataService, NormalizedPublicDataResponse]> = [];
    const nextIssues: PublicDataIssue[] = [];
    results.forEach((result, index) => {
      const service = DASHBOARD_PUBLIC_DATA_SERVICES[index];
      if (result.status === "fulfilled") { successful.push(result.value); next[service] = result.value[1]; return; }
      const error = result.reason;
      nextIssues.push({ service, code: error instanceof DashboardPublicDataError ? error.code : "UNKNOWN", message: error instanceof Error ? error.message : "조회 실패" });
    });
    const hasData = Object.keys(next).length > 0;
    if (successful.length > 0) { writeCache(next); setUpdatedAt(new Date().toISOString()); }
    setSnapshot(next); setIssues(nextIssues);
    setStatus(nextIssues.length === 0 ? "fresh" : hasData ? "stale" : "error");
  }, []);

  useEffect(() => {
    const task = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(task);
  }, [refresh]);
  const viewModel = useMemo(() => adaptPublicData(snapshot, updatedAt ? new Date(updatedAt) : new Date()), [snapshot, updatedAt]);
  const tidalCurrentNoData = issues.some((issue) => issue.service === "tidal-current" && issue.code === "NO_DATA");
  return {
    ...viewModel,
    riskInput: tidalCurrentNoData ? { ...viewModel.riskInput, currentSpeedCms: null } : viewModel.riskInput,
    status, issues, updatedAt, refresh, tidalCurrentNoData,
  };
}
