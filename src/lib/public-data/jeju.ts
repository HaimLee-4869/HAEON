import "server-only";

import type { PublicDataRequestMap, PublicDataService } from "./types";

export const JEJU_FORECAST_GRIDS = {
  jeju: { name: "제주시", nx: 53, ny: 38 }, hallim: { name: "한림읍", nx: 48, ny: 36 },
  aewol: { name: "애월읍", nx: 49, ny: 37 }, gujwa: { name: "구좌읍", nx: 59, ny: 38 },
  jocheon: { name: "조천읍", nx: 55, ny: 39 }, hangyeong: { name: "한경면", nx: 46, ny: 35 },
  chujado: { name: "추자면", nx: 48, ny: 48 }, udo: { name: "우도면", nx: 60, ny: 38 },
  seogwipo: { name: "서귀포시", nx: 52, ny: 33 }, daejeong: { name: "대정읍", nx: 48, ny: 32 },
  namwon: { name: "남원읍", nx: 56, ny: 33 }, seongsan: { name: "성산읍", nx: 60, ny: 37 },
  andeok: { name: "안덕면", nx: 49, ny: 32 }, pyoseon: { name: "표선면", nx: 58, ny: 34 },
} as const;

export const JEJU_OCEAN_STATIONS = ["TW_0075", "KG_0021", "KG_0028"] as const;
export const JEJU_TIDE_STATIONS = ["DT_0004", "DT_0010", "DT_0022", "DT_0023"] as const;
export const DEFAULT_TIDAL_CURRENT_STATION = "HF_0041";
export const JEJU_MARINE_FORECAST_AREAS = ["12B10301", "12B10302", "12B10303", "12B10304"] as const;
export const JEJU_WEATHER_ALERT_STATION = "184";

export const PUBLIC_DATA_CACHE_SECONDS: Record<PublicDataService, number> = {
  "weather-alert": 300, "short-term-forecast": 1_800, "wave-observation": 300, "tidal-current": 300,
  "tidal-observation": 300, "tide-forecast": 21_600, "ocean-buoy": 300, "marine-forecast": 10_800,
};

function kstParts(date = new Date()): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { date: `${value("year")}${value("month")}${value("day")}`, hour: Number(value("hour")) };
}

function shortTermBase(now = new Date()): { base_date: string; base_time: string } {
  const current = kstParts(now);
  const available = [2, 5, 8, 11, 14, 17, 20, 23].filter((hour) => hour <= current.hour - 1).at(-1);
  if (available !== undefined) return { base_date: current.date, base_time: `${String(available).padStart(2, "0")}00` };
  return { base_date: kstParts(new Date(now.getTime() - 86_400_000)).date, base_time: "2300" };
}

function pick<T extends string>(candidate: string | null, allowed: readonly T[], fallback: T): T {
  return candidate !== null && allowed.includes(candidate as T) ? candidate as T : fallback;
}

export function createJejuRequest<S extends PublicDataService>(service: S, searchParams = new URLSearchParams()): PublicDataRequestMap[S] {
  const today = kstParts().date;
  let request: PublicDataRequestMap[PublicDataService];
  switch (service) {
    case "weather-alert": request = { pageNo: 1, numOfRows: 20, dataType: "JSON", stnId: JEJU_WEATHER_ALERT_STATION, fromTmFc: today, toTmFc: today }; break;
    case "short-term-forecast": {
      const key = searchParams.get("area") ?? "jeju";
      const grid = JEJU_FORECAST_GRIDS[key as keyof typeof JEJU_FORECAST_GRIDS] ?? JEJU_FORECAST_GRIDS.jeju;
      request = { pageNo: 1, numOfRows: 1_000, dataType: "JSON", ...shortTermBase(), nx: grid.nx, ny: grid.ny }; break;
    }
    case "wave-observation": case "ocean-buoy":
      request = { pageNo: 1, numOfRows: 100, type: "json", obsCode: pick(searchParams.get("station"), JEJU_OCEAN_STATIONS, "TW_0075"), reqDate: today }; break;
    case "tidal-current":
      request = { pageNo: 1, numOfRows: 100, type: "json", obsCode: DEFAULT_TIDAL_CURRENT_STATION, reqDate: `${today}${String(kstParts().hour).padStart(2, "0")}` }; break;
    case "tidal-observation": case "tide-forecast":
      request = { pageNo: 1, numOfRows: 100, type: "json", obsCode: pick(searchParams.get("station"), JEJU_TIDE_STATIONS, "DT_0004"), reqDate: today }; break;
    case "marine-forecast":
      request = { pageNo: 1, numOfRows: 100, dataType: "JSON", regId: pick(searchParams.get("area"), JEJU_MARINE_FORECAST_AREAS, "12B10301") }; break;
  }
  return request as PublicDataRequestMap[S];
}
