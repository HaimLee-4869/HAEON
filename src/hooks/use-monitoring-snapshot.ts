"use client";
import { useCallback } from "react";
import { createRepositories } from "@/lib/repositories/repository-factory";
import type { MonitoringSnapshot } from "@/lib/repositories/monitoring-repository";
import { useRepositorySnapshot } from "@/hooks/use-repository-snapshot";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";

export function useMonitoringSnapshot() {
  const load = useCallback((client?: SupabaseClient<Database>) => createRepositories({ client }).monitoring.getMonitoringSnapshot(), []);
  const isEmpty = useCallback((snapshot: MonitoringSnapshot) => snapshot.users.length === 0 && snapshot.devices.length === 0, []);
  return useRepositorySnapshot(load, isEmpty);
}
