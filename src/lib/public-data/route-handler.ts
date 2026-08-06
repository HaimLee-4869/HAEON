import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { publicDataClients } from "./clients";
import { isPublicDataError, type PublicDataErrorCode } from "./errors";
import { createJejuRequest, PUBLIC_DATA_CACHE_SECONDS } from "./jeju";
import type { PublicDataService } from "./types";

const clients = {
  "weather-alert": publicDataClients.weatherAlert,
  "short-term-forecast": publicDataClients.shortTermForecast,
  "wave-observation": publicDataClients.waveObservation,
  "tidal-current": publicDataClients.tidalCurrent,
  "tidal-observation": publicDataClients.tidalObservation,
  "tide-forecast": publicDataClients.tideForecast,
  "ocean-buoy": publicDataClients.oceanBuoy,
  "marine-forecast": publicDataClients.marineForecast,
} as const;

const statusByCode: Record<PublicDataErrorCode, number> = {
  CONFIGURATION: 503, TIMEOUT: 504, NETWORK: 502, HTTP: 502, AUTHENTICATION: 502, UPSTREAM_ERROR: 502, NO_DATA: 404, PARSE: 502,
};

export async function fetchPublicData(service: PublicDataService, searchParams = new URLSearchParams()) {
  switch (service) {
    case "weather-alert": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "short-term-forecast": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "wave-observation": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "tidal-current": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "tidal-observation": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "tide-forecast": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "ocean-buoy": return clients[service].fetch(createJejuRequest(service, searchParams));
    case "marine-forecast": return clients[service].fetch(createJejuRequest(service, searchParams));
  }
}

export function createPublicDataRoute(service: PublicDataService) {
  return async function GET(request: NextRequest): Promise<NextResponse> {
    try {
      const data = await fetchPublicData(service, request.nextUrl.searchParams);
      const maxAge = PUBLIC_DATA_CACHE_SECONDS[service];
      return NextResponse.json(data, {
        headers: { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}` },
      });
    } catch (error: unknown) {
      const code = isPublicDataError(error) ? error.code : "UPSTREAM_ERROR";
      return NextResponse.json(
        { error: { code, message: code === "NO_DATA" ? "현재 조회 가능한 데이터가 없습니다." : "공공데이터를 조회하지 못했습니다." } },
        { status: statusByCode[code], headers: { "Cache-Control": "no-store" } },
      );
    }
  };
}
