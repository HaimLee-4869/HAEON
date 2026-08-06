import { isPublicDataError } from "./errors";
import type { NormalizedPublicDataResponse, PublicDataService } from "./types";

export const PUBLIC_DATA_HEALTH_SERVICES: readonly PublicDataService[] = [
  "weather-alert", "short-term-forecast", "wave-observation", "tidal-current",
  "tidal-observation", "tide-forecast", "ocean-buoy", "marine-forecast",
];

export async function checkPublicDataHealth(
  fetcher: (service: PublicDataService) => Promise<NormalizedPublicDataResponse>,
) {
  const checks = [];
  for (const service of PUBLIC_DATA_HEALTH_SERVICES) {
    const startedAt = Date.now();
    try {
      const result = await fetcher(service);
      checks.push({ service, status: "success" as const, healthy: true, itemCount: result.items.length, code: null, upstreamStatus: 200, durationMs: Date.now() - startedAt });
    } catch (error: unknown) {
      const code = isPublicDataError(error) ? error.code : "UPSTREAM_ERROR";
      const upstreamStatus = isPublicDataError(error) ? error.options.status ?? null : null;
      checks.push({ service, status: code === "NO_DATA" ? "no_data" as const : "error" as const, healthy: code === "NO_DATA", itemCount: null, code, upstreamStatus, durationMs: Date.now() - startedAt });
    }
  }
  return { healthy: checks.every((check) => check.status !== "error"), checkedAt: new Date().toISOString(), services: checks };
}
