import type { RiskInput, WeatherAlert } from "@/domain/risk/risk-types";
import type { MarineDashboardData, PublicDataSnapshot, PublicDataViewModel, TideEvent } from "./dashboard-types";
import type { NormalizedPublicDataRecord } from "./types";

function finite(value: unknown): number | null {
  const result = typeof value === "number" ? value : Number(value);
  return value === null || value === "" || !Number.isFinite(result) ? null : result;
}

function rawNumber(record: NormalizedPublicDataRecord | undefined, ...keys: string[]): number | null {
  if (!record) return null;
  for (const key of keys) {
    const result = finite(record.values[key] ?? record.raw[key]);
    if (result !== null) return result;
  }
  return null;
}

function latest(items: readonly NormalizedPublicDataRecord[] | undefined): NormalizedPublicDataRecord | undefined {
  return items?.reduce<NormalizedPublicDataRecord | undefined>((selected, item) => {
    if (!selected) return item;
    const itemTime = Date.parse(item.observedAt ?? item.forecastAt ?? "");
    const selectedTime = Date.parse(selected.observedAt ?? selected.forecastAt ?? "");
    return Number.isFinite(itemTime) && (!Number.isFinite(selectedTime) || itemTime > selectedTime) ? item : selected;
  }, undefined);
}

function forecastValue(snapshot: PublicDataSnapshot, category: string): string | number | null {
  const record = latest(snapshot["short-term-forecast"]?.items.filter((item) => item.values.category === category));
  return record?.values.value ?? null;
}

function precipitation(value: string | number | null): number | null {
  if (value === null) return null;
  if (/없음|강수없음/.test(String(value))) return 0;
  const match = String(value).match(/[0-9.]+/);
  return match ? Number(match[0]) : null;
}

export function formatCurrentObservation(
  direction: number | null,
  speed: number | null,
  isNoData: boolean,
): string {
  if (direction === null || speed === null) return "현재 조류 관측 데이터 없음";
  return `${direction.toFixed(0)} ° · ${speed.toFixed(1)} cm/s${isNoData ? " · 최근 정상값" : ""}`;
}

function weatherAlert(title: string): WeatherAlert {
  if (/풍랑경보/.test(title)) return "wave_warning";
  if (/풍랑주의보/.test(title)) return "wave_advisory";
  return "none";
}

function tideType(record: NormalizedPublicDataRecord): "high" | "low" {
  const type = String(record.values.tideType ?? record.raw.extrSe ?? "").toLowerCase();
  return type === "2" || type === "4" || type.includes("저") || type.includes("low") ? "low" : "high";
}

function nextTides(snapshot: PublicDataSnapshot, now: Date): TideEvent[] {
  const items = snapshot["tide-forecast"]?.items ?? [];
  const future = items.filter((item) => {
    const timestamp = Date.parse(item.forecastAt ?? "");
    return Number.isFinite(timestamp) && timestamp >= now.getTime();
  });
  const source = future.length > 0 ? future : items;
  return [...source]
    .sort((a, b) => Date.parse(a.forecastAt ?? "") - Date.parse(b.forecastAt ?? ""))
    .slice(0, 2)
    .map((item) => ({ type: tideType(item), at: item.forecastAt ?? "", levelCm: rawNumber(item, "tideLevel", "predcTdlvVl") }));
}

export function adaptPublicData(snapshot: PublicDataSnapshot, now = new Date()): PublicDataViewModel {
  const alertRecord = latest(snapshot["weather-alert"]?.items);
  const wave = latest(snapshot["wave-observation"]?.items);
  const buoy = latest(snapshot["ocean-buoy"]?.items);
  const tide = latest(snapshot["tidal-observation"]?.items);
  const current = latest(snapshot["tidal-current"]?.items);
  const forecast = snapshot["marine-forecast"]?.items[0];
  const alertTitle = String(alertRecord?.values.title ?? alertRecord?.raw.title ?? "기상특보 정보 없음");
  const tides = nextTides(snapshot, now);
  const observedWind = rawNumber(buoy ?? tide, "windSpeed", "wspd");
  const forecastWind = finite(forecastValue(snapshot, "WSD"));
  const precipitationMm = precipitation(forecastValue(snapshot, "PCP"));
  const precipitationProbability = finite(forecastValue(snapshot, "POP"));
  const precipitationTypeValue = forecastValue(snapshot, "PTY");
  const marine: MarineDashboardData = {
    weatherAlert: weatherAlert(alertTitle),
    weatherAlertTitle: alertTitle,
    windSpeedMps: observedWind ?? forecastWind,
    maxWindSpeedMps: rawNumber(buoy ?? tide, "maxWindSpeed", "maxMmntWspd"),
    waveHeightM: rawNumber(wave ?? buoy, "waveHeight", "wvhgt"),
    maxWaveHeightM: rawNumber(wave ?? buoy, "maxWaveHeight", "maxWvhgt"),
    wavePeriodSeconds: rawNumber(wave ?? buoy, "wavePeriod", "wvpd"),
    waterTemperatureC: rawNumber(tide ?? buoy, "waterTemperature", "wtem"),
    currentDirectionDegrees: rawNumber(current, "currentDirection", "crdir"),
    currentSpeedCms: rawNumber(current, "currentSpeed", "crsp"),
    tideLevelCm: rawNumber(tide, "tideLevel", "bscTdlvHgt"),
    nextTides: tides,
    marineForecast: String(forecast?.values.text ?? forecast?.raw.wf ?? "해상예보 정보 없음"),
    precipitationMm,
    precipitationProbability,
    precipitationType: precipitationTypeValue === null ? null : String(precipitationTypeValue),
    windSource: observedWind !== null ? "ocean-observation" : forecastWind !== null ? "short-term-forecast" : null,
    observedAt: buoy?.observedAt ?? tide?.observedAt ?? wave?.observedAt ?? null,
    updatedAt: now.toISOString(),
  };
  const riskInput: RiskInput = {
    assessedAt: now.toISOString(), weatherAlert: marine.weatherAlert,
    windSpeedMps: marine.windSpeedMps, maxWindSpeedMps: marine.maxWindSpeedMps,
    waveHeightM: marine.waveHeightM, maxWaveHeightM: marine.maxWaveHeightM,
    currentSpeedCms: marine.currentSpeedCms, waterTemperatureC: marine.waterTemperatureC,
    tideLevelCm: marine.tideLevelCm,
    nextHighTideAt: tides.find((event) => event.type === "high")?.at ?? null,
    precipitationMm: marine.precipitationMm,
    precipitationProbability: marine.precipitationProbability,
  };
  return { marine, riskInput };
}
