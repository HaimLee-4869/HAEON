import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { publicDataClients } from "./clients";
import { createJejuRequest, PUBLIC_DATA_CACHE_SECONDS } from "./jeju";
import { publicDataErrorResponse, publicDataSuccessResponse } from "./route-response";
import type { NormalizedPublicDataResponse, PublicDataService } from "./types";
import { withPublicDataCors } from "./cors";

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

export function createPublicDataRoute(
  service: PublicDataService,
  fetcher: (service: PublicDataService, searchParams?: URLSearchParams) => Promise<NormalizedPublicDataResponse> = fetchPublicData,
) {
  return withPublicDataCors(async function GET(request: NextRequest): Promise<NextResponse> {
    try {
      const data = await fetcher(service, request.nextUrl.searchParams);
      const maxAge = PUBLIC_DATA_CACHE_SECONDS[service];
      return publicDataSuccessResponse(service, data, maxAge);
    } catch (error: unknown) {
      return publicDataErrorResponse(service, error);
    }
  });
}
