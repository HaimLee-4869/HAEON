import { XMLParser } from "fast-xml-parser";

import { PublicDataError, PublicDataNoDataError } from "../errors";
import type {
  NormalizedPublicDataRecord,
  NormalizedPublicDataResponse,
  PublicDataFormat,
  PublicDataParser,
  PublicDataService,
} from "../types";

type UnknownRecord = Record<string, unknown>;

const xmlParser = new XMLParser({ ignoreAttributes: false, trimValues: true, parseTagValue: false });
const NO_DATA_CODES = new Set(["03", "INFO-200", "NO_DATA", "NODATA"]);
const AUTHENTICATION_CODES = new Set(["20", "30", "31", "32", "SERVICE_KEY_IS_NOT_REGISTERED_ERROR", "SERVICE_ACCESS_DENIED_ERROR"]);
const SUCCESS_CODES = new Set(["00", "0", "INFO-000", "NORMAL_SERVICE", "SUCCESS"]);

function record(value: unknown): UnknownRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : {};
}
function first(source: UnknownRecord, ...keys: string[]): unknown {
  for (const key of keys) if (source[key] !== undefined && source[key] !== "") return source[key];
  return undefined;
}
function text(value: unknown): string | null {
  return value === undefined || value === null || value === "" ? null : String(value);
}
function number(value: unknown): number | null {
  const parsed = Number(value);
  return value === undefined || value === null || value === "" || !Number.isFinite(parsed) ? null : parsed;
}
function dateTime(date: unknown, time?: unknown): string | null {
  const raw = `${text(date) ?? ""}${text(time) ?? ""}`.replace(/[^0-9]/g, "");
  if (raw.length < 8) return text(date);
  const padded = raw.padEnd(14, "0");
  return `${padded.slice(0, 4)}-${padded.slice(4, 6)}-${padded.slice(6, 8)}T${padded.slice(8, 10)}:${padded.slice(10, 12)}:${padded.slice(12, 14)}+09:00`;
}
function decode(input: string | unknown, hint?: PublicDataFormat): { root: UnknownRecord; format: PublicDataFormat } {
  if (typeof input !== "string") return { root: record(input), format: hint ?? "json" };
  const format = hint ?? (input.trimStart().startsWith("<") ? "xml" : "json");
  try {
    return { root: record(format === "xml" ? xmlParser.parse(input) : JSON.parse(input)), format };
  } catch (cause) {
    throw new PublicDataError(`공공데이터 ${format.toUpperCase()} 응답을 해석할 수 없습니다.`, "PARSE", { cause });
  }
}
function envelope(root: UnknownRecord) {
  const serviceError = record(first(root, "OpenAPI_ServiceResponse", "openAPI_ServiceResponse"));
  if (Object.keys(serviceError).length > 0) {
    const errorHeader = record(first(serviceError, "cmmMsgHeader", "header") ?? serviceError);
    const errorCode = text(first(errorHeader, "returnReasonCode", "resultCode", "code")) ?? "UNKNOWN";
    const errorMessage = text(first(errorHeader, "returnAuthMsg", "errMsg", "resultMsg", "message")) ?? "UPSTREAM_ERROR";
    if (NO_DATA_CODES.has(errorCode.toUpperCase())) throw new PublicDataNoDataError(errorMessage, errorCode);
    if (AUTHENTICATION_CODES.has(errorCode.toUpperCase()) || /AUTH|SERVICE.?KEY/i.test(errorMessage)) {
      throw new PublicDataError(errorMessage, "AUTHENTICATION", { upstreamCode: errorCode });
    }
    throw new PublicDataError(errorMessage, "UPSTREAM_ERROR", { upstreamCode: errorCode });
  }
  const response = record(first(root, "response", "result") ?? root);
  const header = record(first(response, "header", "result") ?? first(root, "header") ?? {});
  const body = record(first(response, "body") ?? first(root, "body") ?? response);
  const resultCode = text(first(header, "resultCode", "result_code", "code")) ?? "00";
  const resultMessage = text(first(header, "resultMsg", "resultMessage", "result_msg", "message")) ?? "NORMAL_SERVICE";
  if (NO_DATA_CODES.has(resultCode.toUpperCase())) throw new PublicDataNoDataError(resultMessage, resultCode);
  if (AUTHENTICATION_CODES.has(resultCode.toUpperCase()) || /AUTH|SERVICE.?KEY/i.test(resultMessage)) {
    throw new PublicDataError(resultMessage, "AUTHENTICATION", { upstreamCode: resultCode });
  }
  if (!SUCCESS_CODES.has(resultCode.toUpperCase())) {
    throw new PublicDataError(resultMessage, "UPSTREAM_ERROR", { upstreamCode: resultCode });
  }
  const itemsContainer = first(body, "items", "data") ?? first(response, "data") ?? [];
  const itemValue = first(record(itemsContainer), "item", "data") ?? itemsContainer;
  const items = Array.isArray(itemValue) ? itemValue.map(record) : Object.keys(record(itemValue)).length ? [record(itemValue)] : [];
  if (items.length === 0) throw new PublicDataNoDataError(resultMessage, resultCode);
  return { body, items, resultCode, resultMessage };
}

const mappings: Record<PublicDataService, Record<string, string[]>> = {
  "weather-alert": { title: ["title", "warnVar"], level: ["warnStress", "level"], area: ["warnArea", "area"], command: ["command", "cmd"] },
  "short-term-forecast": { category: ["category"], value: ["fcstValue", "value"], baseValue: ["obsrValue"] },
  "wave-observation": { waveHeight: ["wvhgt", "wave_height", "waveHeight", "wh"], wavePeriod: ["wvpd", "wave_period", "wavePeriod"], waveDirection: ["wvdrct", "wave_dir", "waveDirection"] },
  "tidal-current": { currentDirection: ["crdir", "current_dir", "currentDirection"], currentSpeed: ["crsp", "current_speed", "currentSpeed"] },
  "tidal-observation": { tideLevel: ["bscTdlvHgt", "tide_level", "tideLevel"], waterTemperature: ["wtem", "water_temp", "waterTemperature"] },
  "tide-forecast": { tideLevel: ["predcTdlvVl", "tph_level", "tideLevel"], tideType: ["extrSe", "hl_code", "tideType"] },
  "ocean-buoy": { waterTemperature: ["wtem", "water_temp", "waterTemperature"], airTemperature: ["artmp", "air_temp", "airTemperature"], windSpeed: ["wspd", "wind_speed", "windSpeed"], waveHeight: ["wvhgt", "wave_height", "waveHeight"] },
  "marine-forecast": {
    text: ["wf", "wfSv", "forecastText", "text"], windDirectionFrom: ["wd1"], windDirectionTo: ["wd2"],
    windSpeedMin: ["ws1"], windSpeedMax: ["ws2"], waveHeightMin: ["wh1"], waveHeightMax: ["wh2"],
    weather3Am: ["wf3Am"], weather3Pm: ["wf3Pm"], waveHeight3Am: ["wh3A"], waveHeight3Pm: ["wh3B"],
    weather4Am: ["wf4Am"], weather4Pm: ["wf4Pm"], waveHeight4Am: ["wh4A"], waveHeight4Pm: ["wh4B"],
    weather5Am: ["wf5Am"], weather5Pm: ["wf5Pm"], waveHeight5Am: ["wh5A"], waveHeight5Pm: ["wh5B"],
  },
};

function normalize(service: PublicDataService, item: UnknownRecord): NormalizedPublicDataRecord {
  const values: Record<string, string | number | null> = {};
  Object.entries(mappings[service]).forEach(([name, keys]) => {
    const value = first(item, ...keys);
    values[name] = typeof value === "number" ? value : text(value);
  });
  return {
    service,
    observedAt: dateTime(first(item, "obsrvnDt", "data_time", "record_time", "tm", "obsTime", "obs_time")),
    forecastAt: dateTime(first(item, "predcDt", "fcstDate", "tide_time", "forecast_date"), first(item, "fcstTime", "forecast_time")),
    location: {
      id: text(first(item, "stnId", "obs_code", "stationId", "nx")),
      name: text(first(item, "obsvtrNm", "stnName", "obs_post_name", "stationName", "regId")),
      coordinate: number(first(item, "lat", "latitude")) !== null && number(first(item, "lot", "lon", "longitude")) !== null
        ? { latitude: number(first(item, "lat", "latitude"))!, longitude: number(first(item, "lot", "lon", "longitude"))! }
        : null,
    },
    values,
    raw: item,
  };
}

export function createPublicDataParser(service: PublicDataService): PublicDataParser {
  return {
    parse(input, formatHint) {
      const { root, format } = decode(input, formatHint);
      const parsed = envelope(root);
      return {
        service,
        items: parsed.items.map((item) => normalize(service, item)),
        page: {
          number: number(first(parsed.body, "pageNo", "page")),
          size: number(first(parsed.body, "numOfRows", "pageSize")),
          totalCount: number(first(parsed.body, "totalCount", "total_count")),
        },
        meta: { resultCode: parsed.resultCode, resultMessage: parsed.resultMessage, format },
      } satisfies NormalizedPublicDataResponse;
    },
  };
}

export const publicDataParsers = {
  weatherAlert: createPublicDataParser("weather-alert"), shortTermForecast: createPublicDataParser("short-term-forecast"),
  waveObservation: createPublicDataParser("wave-observation"), tidalCurrent: createPublicDataParser("tidal-current"),
  tidalObservation: createPublicDataParser("tidal-observation"), tideForecast: createPublicDataParser("tide-forecast"),
  oceanBuoy: createPublicDataParser("ocean-buoy"), marineForecast: createPublicDataParser("marine-forecast"),
} as const;
