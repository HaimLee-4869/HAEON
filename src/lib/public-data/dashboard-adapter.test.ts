import { describe, expect, it } from "vitest";
import { adaptPublicData, formatCurrentObservation } from "./dashboard-adapter";
import type { NormalizedPublicDataRecord, NormalizedPublicDataResponse, PublicDataService } from "./types";

function response(service: PublicDataService, records: Array<Partial<NormalizedPublicDataRecord> & { values?: Record<string, string | number | null>; raw?: Record<string, unknown> }>): NormalizedPublicDataResponse {
  return {
    service,
    items: records.map((item) => ({
      service, observedAt: item.observedAt ?? null, forecastAt: item.forecastAt ?? null,
      location: item.location ?? { id: null, name: null, coordinate: null }, values: item.values ?? {}, raw: item.raw ?? {},
    })),
    page: { number: 1, size: records.length, totalCount: records.length },
    meta: { resultCode: "00", resultMessage: "NORMAL_SERVICE", format: "json" },
  };
}

describe("dashboard public data adapter", () => {
  it("labels missing weather data as unavailable instead of a normal observation", () => {
    const result = adaptPublicData({}, new Date("2026-08-06T06:30:00.000Z"));

    expect(result.marine.weatherAlertTitle).toBe("기상특보 정보 없음");
    expect(result.marine.waveHeightM).toBeNull();
    expect(result.marine.marineForecast).toBe("해상예보 정보 없음");
  });

  it("does not add a fast-current factor when current observations are absent", () => {
    const result = adaptPublicData({}, new Date("2026-08-07T01:00:00.000Z"));
    expect(result.riskInput.currentSpeedCms).toBeNull();
    expect(formatCurrentObservation(null, null, true)).toBe("현재 조류 관측 데이터 없음");
    expect(formatCurrentObservation(180, 12, true)).toContain("최근 정상값");
  });

  it("selects latest observations and converts them to the risk engine input", () => {
    const now = new Date("2026-08-06T06:30:00.000Z");
    const result = adaptPublicData({
      "weather-alert": response("weather-alert", [{ values: { title: "제주 남부 풍랑주의보 발표" } }]),
      "wave-observation": response("wave-observation", [
        { observedAt: "2026-08-06T14:00:00+09:00", values: { waveHeight: 0.8, wavePeriod: 8.2 } },
        { observedAt: "2026-08-06T15:20:00+09:00", values: { waveHeight: 1.1, wavePeriod: 9.6 }, raw: { maxWvhgt: 1.7 } },
      ]),
      "ocean-buoy": response("ocean-buoy", [{ observedAt: "2026-08-06T15:20:00+09:00", values: { windSpeed: 7.8, waterTemperature: 29.86 }, raw: { maxMmntWspd: 10.9, crdir: 9.8, crsp: 3.2 } }]),
      "tidal-observation": response("tidal-observation", [{ values: { tideLevel: 233, waterTemperature: 23.8 } }]),
      "tide-forecast": response("tide-forecast", [
        { forecastAt: "2026-08-06T16:40:00+09:00", values: { tideLevel: 231, tideType: "3" } },
        { forecastAt: "2026-08-06T22:53:00+09:00", values: { tideLevel: 105, tideType: "4" } },
      ]),
      "marine-forecast": response("marine-forecast", [{ values: { text: "구름많음" } }]),
      "short-term-forecast": response("short-term-forecast", [
        { forecastAt: "2026-08-06T16:00:00+09:00", values: { category: "PCP", value: "3.0mm" } },
        { forecastAt: "2026-08-06T16:00:00+09:00", values: { category: "POP", value: "80" } },
        { forecastAt: "2026-08-06T16:00:00+09:00", values: { category: "WSD", value: "12" } },
      ]),
    }, now);
    expect(result.marine.weatherAlert).toBe("wave_advisory");
    expect(result.marine.waveHeightM).toBe(1.1);
    expect(result.marine.wavePeriodSeconds).toBe(9.6);
    expect(result.marine.currentSpeedCms).toBeNull();
    expect(result.marine.nextTides.map((event) => event.type)).toEqual(["high", "low"]);
    expect(result.riskInput.maxWindSpeedMps).toBe(10.9);
    expect(result.riskInput.nextHighTideAt).toBe("2026-08-06T16:40:00+09:00");
    expect(result.riskInput.precipitationMm).toBe(3);
    expect(result.marine.precipitationProbability).toBe(80);
    expect(result.marine.windSpeedMps).toBe(7.8);
    expect(result.marine.windSource).toBe("ocean-observation");
  });
});
