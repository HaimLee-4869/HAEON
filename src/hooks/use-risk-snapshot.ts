"use client";
import { useCallback } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useRepositorySnapshot } from "@/hooks/use-repository-snapshot";
import { createRepositories } from "@/lib/repositories/repository-factory";
import type { RiskSnapshot } from "@/lib/repositories/monitoring-repository";
import type { Database } from "@/types/supabase";

export function useRiskSnapshot() {
  const load = useCallback((client?: SupabaseClient<Database>) => createRepositories({ client }).risk.getRiskSnapshot(), []);
  const isEmpty = useCallback((snapshot: RiskSnapshot) => snapshot.markers.length === 0 && snapshot.alerts.length === 0, []);
  return useRepositorySnapshot(load, isEmpty);
}
