"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { resolveRepositoryMode } from "@/lib/repositories/repository-factory";
import { RepositoryError, type RepositoryErrorCode } from "@/lib/repositories/repository-errors";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/types/supabase";
import { useRealtimeStatus } from "@/components/realtime-provider";

export type SnapshotStatus = "loading" | "ready" | "empty" | "UNAUTHENTICATED" | "ACCESS_DENIED" | "error";
export type SnapshotState<T> = { data: T | null; status: SnapshotStatus; error: string | null; refresh: () => void; refreshing: boolean };

const clients: { browser?: SupabaseClient<Database> } = {};
function browserClient(): SupabaseClient<Database> { return clients.browser ??= getBrowserClient(); }

export function useRepositorySnapshot<T>(load: (client?: SupabaseClient<Database>) => Promise<T>, isEmpty: (value: T) => boolean, pollMs = 30_000): SnapshotState<T> {
  const realtime = useRealtimeStatus();
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<SnapshotStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(false);
  const running = useRef<Promise<void> | null>(null);

  const run = useCallback(() => {
    if (running.current) return running.current;
    const request = (async () => {
      if (mounted.current) setRefreshing(true);
      try {
        const mode = resolveRepositoryMode();
        const client = mode === "supabase" ? browserClient() : undefined;
        if (client) {
          const { data: sessionData, error: sessionError } = await client.auth.getSession();
          if (sessionError || !sessionData.session) throw new RepositoryError("UNAUTHENTICATED", "로그인 세션이 만료되었습니다.", { cause: sessionError ?? undefined });
        }
        const next = await load(client);
        if (!mounted.current) return;
        setData(next); setStatus(isEmpty(next) ? "empty" : "ready"); setError(null);
      } catch (cause: unknown) {
        if (!mounted.current) return;
        const code: RepositoryErrorCode | null = cause instanceof RepositoryError ? cause.code : null;
        setStatus(code === "UNAUTHENTICATED" || code === "ACCESS_DENIED" ? code : "error");
        setError(cause instanceof Error ? cause.message : "데이터를 불러오지 못했습니다.");
      } finally {
        if (mounted.current) setRefreshing(false);
        running.current = null;
      }
    })();
    running.current = request;
    return request;
  }, [isEmpty, load]);

  useEffect(() => {
    mounted.current = true;
    void run();
    const timer = realtime.state === "live" ? undefined : window.setInterval(() => { if (document.visibilityState === "visible") void run(); }, pollMs);
    return () => { mounted.current = false; if (timer !== undefined) window.clearInterval(timer); };
  }, [pollMs, realtime.revision, realtime.state, run]);

  return { data, status, error, refresh: () => { void run(); }, refreshing };
}
