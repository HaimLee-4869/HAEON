import type { NormalizedPublicDataResponse, PublicDataService } from "./types";

const REQUEST_TIMEOUT_MS = 8_000;

export const DASHBOARD_PUBLIC_DATA_SERVICES: readonly PublicDataService[] = [
  "weather-alert", "short-term-forecast", "wave-observation", "tidal-current",
  "tidal-observation", "tide-forecast", "ocean-buoy", "marine-forecast",
];

type ErrorEnvelope = { error?: { code?: unknown; message?: unknown } };
type NoDataEnvelope = { status?: unknown; data?: unknown; message?: unknown; service?: unknown };

export class DashboardPublicDataError extends Error {
  constructor(public readonly service: PublicDataService, public readonly code: string, message: string) {
    super(message);
    this.name = "DashboardPublicDataError";
  }
}

function isResponse(value: unknown, service: PublicDataService): value is NormalizedPublicDataResponse {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as { service?: unknown; items?: unknown };
  return candidate.service === service && Array.isArray(candidate.items);
}

export async function getPublicData(service: PublicDataService): Promise<NormalizedPublicDataResponse> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`/api/public-data/${service}`, { signal: controller.signal, cache: "no-store" });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const envelope = payload as ErrorEnvelope | null;
      const code = typeof envelope?.error?.code === "string" ? envelope.error.code : `HTTP_${response.status}`;
      const message = typeof envelope?.error?.message === "string" ? envelope.error.message : "공공데이터를 조회하지 못했습니다.";
      throw new DashboardPublicDataError(service, code, message);
    }
    const noData = payload as NoDataEnvelope | null;
    if (noData?.status === "no_data" && noData.data === null && noData.service === service) {
      throw new DashboardPublicDataError(service, "NO_DATA", typeof noData.message === "string" ? noData.message : "현재 조회 가능한 데이터가 없습니다.");
    }
    if (!isResponse(payload, service)) throw new DashboardPublicDataError(service, "PARSE", "공공데이터 응답 형식이 올바르지 않습니다.");
    if (payload.items.length === 0) throw new DashboardPublicDataError(service, "NO_DATA", "현재 조회 가능한 데이터가 없습니다.");
    return payload;
  } catch (error: unknown) {
    if (error instanceof DashboardPublicDataError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new DashboardPublicDataError(service, "TIMEOUT", "공공데이터 응답이 지연되고 있습니다.");
    }
    throw new DashboardPublicDataError(service, "NETWORK", "공공데이터 연결에 실패했습니다.");
  } finally {
    window.clearTimeout(timeout);
  }
}
