import "server-only";

import { PublicDataError } from "./errors";

export const PUBLIC_DATA_ENDPOINTS = {
  "weather-alert": "https://apis.data.go.kr/1360000/WthrWrnInfoService/getWthrWrnList",
  "short-term-forecast": "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst",
  "wave-observation": "https://www.khoa.go.kr/api/oceangrid/ObsWaveHight/search.do",
  "tidal-current": "https://www.khoa.go.kr/api/oceangrid/tidalCurrent/search.do",
  "tidal-observation": "https://www.khoa.go.kr/api/oceangrid/tideObsRecent/search.do",
  "tide-forecast": "https://www.khoa.go.kr/api/oceangrid/tideObsPreTab/search.do",
  "ocean-buoy": "https://www.khoa.go.kr/api/oceangrid/buoyObsRecent/search.do",
  "marine-forecast": "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getFcstVersion",
} as const;

export interface PublicDataConfig {
  serviceKey: string;
  timeoutMs: number;
  retries: number;
  retryDelayMs: number;
}

export function getPublicDataConfig(env: NodeJS.ProcessEnv = process.env): PublicDataConfig {
  const serviceKey = env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!serviceKey) {
    throw new PublicDataError("DATA_GO_KR_SERVICE_KEY 환경변수가 필요합니다.", "CONFIGURATION");
  }
  return { serviceKey, timeoutMs: 8_000, retries: 2, retryDelayMs: 250 };
}
