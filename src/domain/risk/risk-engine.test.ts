import assert from "node:assert/strict";
import test from "node:test";
import { calculateRisk } from "./risk-engine.ts";
import { getRiskLevel } from "./risk-rules.ts";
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
    workEndedAt: null,
    workSessionStatus: "active",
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
    hasAssignedDevice: true,
    lastCommunicationAt: "2026-08-06T10:25:00+09:00",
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

test("작업 세션과 작업 상태가 없으면 6시간 이동이 없어도 무활동을 적용하지 않는다", () => {
  const result = calculateRisk(normalInput({
    activityStatus: "returned_safe_zone", workSessionStatus: null,
    workStartedAt: null, plannedWorkEndAt: null,
    lastMovementAt: "2026-08-06T04:30:00+09:00",
  }));
  assert.equal(result.score, 0);
  assert.equal(result.factors.some(({ code }) => code === "prolonged_inactivity"), false);
});

test("완료 세션은 예정 종료시간이 지났어도 작업시간 초과를 적용하지 않는다", () => {
  const result = calculateRisk(normalInput({
    activityStatus: "returned_safe_zone", workSessionStatus: "completed",
    workEndedAt: "2026-08-06T09:30:00+09:00",
    plannedWorkEndAt: "2026-08-06T09:00:00+09:00",
  }));
  assert.equal(result.score, 0);
  assert.equal(result.factors.some(({ code }) => code === "work_overtime"), false);
});

test("진행 중 세션에서 30분 미만 정상 활동에는 무활동을 적용하지 않는다", () => {
  const result = calculateRisk(normalInput({ lastMovementAt: "2026-08-06T10:01:00+09:00" }));
  assert.equal(result.factors.some(({ code }) => code === "prolonged_inactivity"), false);
});

test("진행 중 세션에서 장시간 이동이 없으면 무활동을 적용한다", () => {
  const result = calculateRisk(normalInput({ lastMovementAt: "2026-08-06T09:20:00+09:00" }));
  assert.equal(result.factors.find(({ code }) => code === "prolonged_inactivity")?.score, 35);
});

test("진행 중이고 종료되지 않은 세션만 예정 종료 초과를 적용한다", () => {
  const result = calculateRisk(normalInput({ plannedWorkEndAt: "2026-08-06T10:00:00+09:00" }));
  assert.equal(result.factors.find(({ code }) => code === "work_overtime")?.score, 15);
});

test("마지막 장치 통신 시각은 위치 시각과 별도로 통신 지연을 계산한다", () => {
  const result = calculateRisk(normalInput({
    lastMovementAt: "2026-08-06T10:25:00+09:00",
    lastCommunicationAt: "2026-08-06T10:10:00+09:00",
  }));
  assert.deepEqual(result.factors.map(({ code }) => code), ["communication_delayed"]);
  assert.equal(result.score, 10);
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
  assert.equal(result.factors.find(({ code }) => code === "compound_weather")?.score, 10);
  assert.equal(result.factors.reduce((sum, factor) => sum + factor.score, 0), result.score);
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
  assert.equal(result.factors.reduce((sum, factor) => sum + factor.score, 0), result.score);
});

test("정상 비작업 사용자와 정상 해양환경은 safe 범위다", () => {
  const result = calculateRisk(normalInput({
    activityStatus: "returned_safe_zone", workSessionStatus: null,
    workStartedAt: null, plannedWorkEndAt: null,
    lastMovementAt: "2026-08-06T04:30:00+09:00",
  }));
  assert.ok(result.score >= 0 && result.score <= 19);
  assert.equal(result.level, "safe");
});

test("실제 작업 중 심각한 복합 위험은 danger가 될 수 있다", () => {
  const result = calculateRisk(normalInput({ emergencyButton: true, isInDangerZone: true }));
  assert.equal(result.score, 90);
  assert.equal(result.level, "danger");
});

test("위험등급 경계값은 공통 기준을 따른다", () => {
  const cases = [
    [0, "safe"], [19, "safe"], [20, "caution"], [44, "caution"],
    [45, "warning"], [69, "warning"], [70, "danger"], [100, "danger"],
  ] as const;
  for (const [score, level] of cases) assert.equal(getRiskLevel(score), level);
});

test("표시되는 위험요인 기여도 합계가 최종 점수 및 등급과 일치한다", () => {
  const result = calculateRisk(normalInput({
    lastMovementAt: "2026-08-06T09:20:00+09:00",
    plannedWorkEndAt: "2026-08-06T09:00:00+09:00",
  }));
  assert.deepEqual(result.factors.map(({ score }) => score), [35, 15]);
  assert.equal(result.factors.reduce((sum, factor) => sum + factor.score, 0), 50);
  assert.equal(result.score, 50);
  assert.equal(result.level, "warning");
});

test("결측 데이터와 유효하지 않은 시각은 위험으로 간주하지 않는다", () => {
  const result = calculateRisk({ assessedAt: ASSESSED_AT, lastMovementAt: "invalid-date" });
  assert.deepEqual(result, { score: 0, level: "safe", factors: [] });
});

test("긴급 버튼·저전력·통신 지연·비정상 속도를 장치 위험으로 계산한다", () => {
  const result = calculateRisk(normalInput({ emergencyButton: true, batteryLevel: 9, communicationDelayMinutes: 15, speedKmh: 18 }));
  assert.equal(result.score, 100);
  assert.deepEqual(result.factors.map(({ code }) => code), ["communication_delayed", "emergency_button", "low_battery", "abnormal_speed"]);
});

test("단기예보 강수는 강수량과 확률을 중복 가산하지 않는다", () => {
  const result = calculateRisk(normalInput({ precipitationMm: 4, precipitationProbability: 90 }));
  assert.equal(result.score, 10);
  assert.equal(result.factors.filter(({ code }) => code === "heavy_precipitation").length, 1);
});

test("A. no active session ignores stale stationary location", () => {
  const result = calculateRisk(normalInput({
    workSessionStatus: null, workStartedAt: null, workEndedAt: null,
    activityStatus: "stationary", lastMovementAt: "2026-08-06T04:30:00+09:00",
  }));
  assert.equal(result.factors.some(({ code }) => code === "prolonged_inactivity"), false);
});

test("B. no active session ignores communication from ten days ago", () => {
  const result = calculateRisk(normalInput({
    workSessionStatus: null, workStartedAt: null, workEndedAt: null,
    lastCommunicationAt: "2026-07-27T10:30:00+09:00",
  }));
  assert.equal(result.factors.some(({ code }) => code === "communication_delayed"), false);
});

test("C. environmental factors remain active without a work session", () => {
  const result = calculateRisk(normalInput({
    workSessionStatus: null, workStartedAt: null, workEndedAt: null,
    weatherAlert: "wave_advisory",
  }));
  assert.equal(result.score, 25);
  assert.equal(result.level, "caution");
  assert.deepEqual(result.factors.map(({ code }) => code), ["wave_advisory"]);
});

test("D. active session triggers prolonged inactivity past threshold", () => {
  const result = calculateRisk(normalInput({ lastMovementAt: "2026-08-06T09:20:00+09:00" }));
  assert.equal(result.factors.find(({ code }) => code === "prolonged_inactivity")?.score, 35);
});

test("E. active session triggers delayed communication past threshold", () => {
  const result = calculateRisk(normalInput({ lastCommunicationAt: "2026-08-06T09:30:00+09:00" }));
  assert.equal(result.factors.find(({ code }) => code === "communication_delayed")?.score, 20);
});

test("F. active session with recent movement and communication triggers neither personal factor", () => {
  const result = calculateRisk(normalInput());
  assert.equal(result.factors.some(({ code }) => code === "prolonged_inactivity"), false);
  assert.equal(result.factors.some(({ code }) => code === "communication_delayed"), false);
});

test("active session does not reuse movement or communication recorded before it started", () => {
  const result = calculateRisk(normalInput({
    workStartedAt: "2026-08-06T10:00:00+09:00",
    lastMovementAt: "2026-08-06T09:00:00+09:00",
    lastCommunicationAt: "2026-08-06T09:00:00+09:00",
  }));
  assert.equal(result.factors.some(({ code }) => code === "prolonged_inactivity"), false);
  assert.equal(result.factors.some(({ code }) => code === "communication_delayed"), false);
});
