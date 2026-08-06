import "server-only";

import { getPublicDataConfig, PUBLIC_DATA_ENDPOINTS } from "../config";
import { PublicDataError, isPublicDataError } from "../errors";
import { PublicDataHttpClient } from "../http-client";
import { createPublicDataParser } from "../parsers";
import type { NormalizedPublicDataResponse, PublicDataRequestMap, PublicDataService, QueryValue } from "../types";

export interface PublicDataClient<S extends PublicDataService> {
  fetch(params: PublicDataRequestMap[S]): Promise<NormalizedPublicDataResponse>;
}

function createClient<S extends PublicDataService>(service: S): PublicDataClient<S> {
  return {
    async fetch(params) {
      const config = getPublicDataConfig();
      const http = new PublicDataHttpClient(config);
      const credential = service === "weather-alert" || service === "short-term-forecast" || service === "marine-forecast"
        ? { ServiceKey: config.serviceKey }
        : { serviceKey: config.serviceKey };
      for (let attempt = 0; attempt <= config.retries; attempt += 1) {
        const text = await http.get(PUBLIC_DATA_ENDPOINTS[service], {
          ...credential,
          ...params,
        } as Record<string, QueryValue>, service);
        try {
          return createPublicDataParser(service).parse(text);
        } catch (error: unknown) {
          if (isPublicDataError(error) && error.code === "UPSTREAM_ERROR" && attempt < config.retries) {
            await new Promise((resolve) => setTimeout(resolve, config.retryDelayMs * 2 ** attempt));
            continue;
          }
          if (isPublicDataError(error) && error.options.status === undefined) {
            throw new PublicDataError(error.message, error.code, { ...error.options, status: 200 });
          }
          throw error;
        }
      }
      throw new PublicDataError("공공데이터 재시도 횟수를 초과했습니다.", "UPSTREAM_ERROR", { status: 200 });
    },
  };
}

export const publicDataClients = {
  weatherAlert: createClient("weather-alert"), shortTermForecast: createClient("short-term-forecast"),
  waveObservation: createClient("wave-observation"), tidalCurrent: createClient("tidal-current"),
  tidalObservation: createClient("tidal-observation"), tideForecast: createClient("tide-forecast"),
  oceanBuoy: createClient("ocean-buoy"), marineForecast: createClient("marine-forecast"),
} as const;
