import "server-only";

import { getPublicDataConfig, PUBLIC_DATA_ENDPOINTS } from "../config";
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
        ? { serviceKey: config.serviceKey }
        : { ServiceKey: config.serviceKey };
      const text = await http.get(PUBLIC_DATA_ENDPOINTS[service], {
        ...credential,
        ...params,
      } as Record<string, QueryValue>);
      return createPublicDataParser(service).parse(text);
    },
  };
}

export const publicDataClients = {
  weatherAlert: createClient("weather-alert"), shortTermForecast: createClient("short-term-forecast"),
  waveObservation: createClient("wave-observation"), tidalCurrent: createClient("tidal-current"),
  tidalObservation: createClient("tidal-observation"), tideForecast: createClient("tide-forecast"),
  oceanBuoy: createClient("ocean-buoy"), marineForecast: createClient("marine-forecast"),
} as const;
