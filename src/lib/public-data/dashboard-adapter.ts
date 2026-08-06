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
  const current = latest(snapshot["tidal-current"]?.items) ?? buoy;
  const forecast = snapshot["marine-forecast"]?.items[0];
  const alertTitle = String(alertRecord?.values.title ?? alertRecord?.raw.title ?? "발효 중인 기상특보 없음");
  const tides = nextTides(snapshot, now);
  const marine: MarineDashboardData = {
    weatherAlert: weatherAlert(alertTitle),
    weatherAlertTitle: alertTitle,
    windSpeedMps: rawNumber(buoy ?? tide, "windSpeed", "wspd"),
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
  };
  return { marine, riskInput };
}
