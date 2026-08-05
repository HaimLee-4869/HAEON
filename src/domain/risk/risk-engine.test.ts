import assert from "node:assert/strict";
import test from "node:test";
import { calculateRisk } from "./risk-engine.ts";
import type { RiskInput } from "./risk-types.ts";

const ASSESSED_AT = "2026-08-06T10:30:00+09:00";

function normalInput(overrides: Partial<RiskInput> = {}): RiskInput {
  return {
    assessedAt: ASSESSED_AT,
    position: { latitude: 33.3617, longitude: 126.5292 },
    activityStatus: "moving",
    lastMovementAt: "2026-08-06T10:25:00+09:00",
    workStartedAt: "2026-08-06T08:00:00+09:00",
    plannedWorkEndAt: "2026-08-06T12:00:00+09:00",
    weatherAlert: "none",
    windSpeedMps: 3.2,
    maxWindSpeedMps: 5.1,
    waveHeightM: 0.8,
    maxWaveHeightM: 1.0,
    currentSpeedCms: 30,
    waterTemperatureC: 18.7,
    tideLevelCm: 142,
    nextHighTideAt: "2026-08-06T13:10:00+09:00",
    communicationStatus: "online",
    isInDangerZone: false,
    ...overrides,
  };
}

test("모든 조건이 정상이면 안전 점수 0을 반환한다", () => {
  assert.deepEqual(calculateRisk(normalInput()), { score: 0, level: "safe", factors: [] });
});

test("풍랑주의보는 25점을 적용한다", () => {
  const result = calculateRisk(normalInput({ weatherAlert: "wave_advisory" }));
  assert.equal(result.score, 25);
  assert.equal(result.level, "caution");
  assert.equal(result.factors[0]?.code, "wave_advisory");
});

test("장시간 움직임 없음은 경과시간의 가장 높은 구간만 적용한다", () => {
  const result = calculateRisk(normalInput({ lastMovementAt: "2026-08-06T09:20:00+09:00" }));
  assert.equal(result.score, 35);
  assert.equal(result.factors.filter(({ code }) => code === "prolonged_inactivity").length, 1);
});

test("위험구역 진입은 30점을 적용한다", () => {
  const result = calculateRisk(normalInput({ isInDangerZone: true }));
  assert.equal(result.score, 30);
  assert.equal(result.factors[0]?.code, "danger_zone_entry");
});

test("장치 통신 끊김은 20점을 적용한다", () => {
  const result = calculateRisk(normalInput({ communicationStatus: "offline" }));
  assert.equal(result.score, 20);
  assert.equal(result.factors[0]?.code, "communication_lost");
});

test("특보·풍속·파고가 동시에 위험하면 최고 구간과 복합 가중치를 적용한다", () => {
  const result = calculateRisk(normalInput({
    weatherAlert: "wave_advisory",
    windSpeedMps: 8,
    maxWindSpeedMps: 10.5,
    waveHeightM: 1.5,
    maxWaveHeightM: 2.2,
  }));
  assert.equal(result.score, 100);
  assert.equal(result.level, "danger");
  assert.deepEqual(result.factors.map(({ code }) => code), ["wave_advisory", "strong_wind", "high_wave", "compound_weather"]);
  assert.equal(result.factors.find(({ code }) => code === "strong_wind")?.score, 25);
  assert.equal(result.factors.find(({ code }) => code === "high_wave")?.score, 40);
  assert.equal(result.factors.find(({ code }) => code === "compound_weather")?.score, 25);
});

test("여러 위험요인의 합계가 100을 넘어도 최종 점수는 100이다", () => {
  const result = calculateRisk(normalInput({
    lastMovementAt: "2026-08-06T08:00:00+09:00",
    plannedWorkEndAt: "2026-08-06T09:00:00+09:00",
    weatherAlert: "wave_warning",
    maxWindSpeedMps: 12,
    maxWaveHeightM: 3,
    currentSpeedCms: 70,
    waterTemperatureC: 10,
    communicationStatus: "offline",
    isInDangerZone: true,
  }));
  assert.equal(result.score, 100);
  assert.equal(result.level, "danger");
  assert.ok(result.factors.reduce((sum, factor) => sum + factor.score, 0) > 100);
});

test("결측 데이터와 유효하지 않은 시각은 위험으로 간주하지 않는다", () => {
  const result = calculateRisk({ assessedAt: ASSESSED_AT, lastMovementAt: "invalid-date" });
  assert.deepEqual(result, { score: 0, level: "safe", factors: [] });
});
