import type { SupabaseClient } from "@supabase/supabase-js";

import { mockMonitoringRepository, mockRiskRepository } from "@/lib/repositories/mock-monitoring-repository";
import type { MonitoringRepository, RiskRepository } from "@/lib/repositories/monitoring-repository";
import {
  SupabaseMonitoringRepository,
  SupabaseRepositoryDataGateway,
  SupabaseRiskRepository,
} from "@/lib/repositories/supabase-repositories";
import { RepositoryError } from "@/lib/repositories/repository-errors";
import type { Database } from "@/types/supabase";

export type RepositoryMode = "mock" | "supabase";
export type RepositorySet = { monitoring: MonitoringRepository; risk: RiskRepository };

export function resolveRepositoryMode(value = process.env.NEXT_PUBLIC_REPOSITORY_MODE): RepositoryMode {
  if (!value || value === "mock") return "mock";
  if (value === "supabase") return "supabase";
  throw new RepositoryError(
    "CONFIGURATION_ERROR",
    "NEXT_PUBLIC_REPOSITORY_MODE는 mock 또는 supabase여야 합니다.",
  );
}

export function createRepositories(options?: {
  mode?: RepositoryMode;
  client?: SupabaseClient<Database>;
}): RepositorySet {
  const mode = options?.mode ?? resolveRepositoryMode();
  if (mode === "mock") return { monitoring: mockMonitoringRepository, risk: mockRiskRepository };
  if (!options?.client) {
    throw new RepositoryError(
      "CONFIGURATION_ERROR",
      "Supabase repository를 사용하려면 인증 세션이 연결된 client를 전달해야 합니다.",
    );
  }
  const gateway = new SupabaseRepositoryDataGateway(options.client);
  return {
    monitoring: new SupabaseMonitoringRepository(gateway),
    risk: new SupabaseRiskRepository(gateway),
  };
}
