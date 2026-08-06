export type PublicDataService =
  | "weather-alert"
  | "short-term-forecast"
  | "wave-observation"
  | "tidal-current"
  | "tidal-observation"
  | "tide-forecast"
  | "ocean-buoy"
  | "marine-forecast";

export type PublicDataFormat = "json" | "xml";
export type QueryValue = string | number | boolean | undefined;

export interface PaginationParams {
  pageNo?: number;
  numOfRows?: number;
  dataType?: "JSON" | "XML";
}

export interface DateRangeParams extends PaginationParams {
  fromTmFc?: string;
  toTmFc?: string;
}

export interface WeatherAlertParams extends DateRangeParams {
  stnId?: string;
}

export interface ShortTermForecastParams extends PaginationParams {
  base_date: string;
  base_time: string;
  nx: number;
  ny: number;
}

export interface OceanStationParams extends PaginationParams {
  pageNo?: number;
  numOfRows?: number;
  type: "json" | "xml";
  obsCode: string;
  reqDate?: string;
}

export type WaveObservationParams = OceanStationParams;
export type TidalCurrentParams = OceanStationParams;
export type TidalObservationParams = OceanStationParams;
export type TideForecastParams = OceanStationParams;
export type OceanBuoyParams = OceanStationParams;

export interface MarineForecastParams extends DateRangeParams {
  regId: string;
}

export interface PublicDataRequestMap {
  "weather-alert": WeatherAlertParams;
  "short-term-forecast": ShortTermForecastParams;
  "wave-observation": WaveObservationParams;
  "tidal-current": TidalCurrentParams;
  "tidal-observation": TidalObservationParams;
  "tide-forecast": TideForecastParams;
  "ocean-buoy": OceanBuoyParams;
  "marine-forecast": MarineForecastParams;
}

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface NormalizedPublicDataRecord {
  service: PublicDataService;
  observedAt: string | null;
  forecastAt: string | null;
  location: {
    id: string | null;
    name: string | null;
    coordinate: Coordinate | null;
  };
  values: Record<string, string | number | null>;
  raw: Record<string, unknown>;
}

export interface NormalizedPublicDataResponse {
  service: PublicDataService;
  items: NormalizedPublicDataRecord[];
  page: { number: number | null; size: number | null; totalCount: number | null };
  meta: { resultCode: string; resultMessage: string; format: PublicDataFormat };
}

export interface PublicDataParser {
  parse(input: string | unknown, formatHint?: PublicDataFormat): NormalizedPublicDataResponse;
}
