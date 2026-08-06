import "server-only";

import { PublicDataError } from "./errors";

export const PUBLIC_DATA_ENDPOINTS = {
  "weather-alert": "https://apis.data.go.kr/1360000/WthrWrnInfoService/getWthrWrnList",
  "short-term-forecast": "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst",
  "wave-observation": "http://apis.data.go.kr/1192136/noonWave/GetNoonWaveApiService",
  "tidal-current": "http://apis.data.go.kr/1192136/hfCurrent/GetHFCurrentApiService",
  "tidal-observation": "http://apis.data.go.kr/1192136/dtRecent/GetDTRecentApiService",
  "tide-forecast": "http://apis.data.go.kr/1192136/tideFcstHghLw/GetTideFcstHghLwApiService",
  "ocean-buoy": "http://apis.data.go.kr/1192136/twRecent/GetTWRecentApiService",
  "marine-forecast": "http://apis.data.go.kr/1360000/VilageFcstMsgService/getSeaFcst",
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
  if (/%[0-9a-f]{2}/i.test(serviceKey)) {
    throw new PublicDataError("DATA_GO_KR_SERVICE_KEY에는 Decoding 인증키를 사용해야 합니다.", "CONFIGURATION");
  }
  return { serviceKey, timeoutMs: 8_000, retries: 2, retryDelayMs: 250 };
}
