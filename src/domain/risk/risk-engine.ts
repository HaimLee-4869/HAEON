import { createFactor, getRiskLevel, highestFiniteValue, RISK_SCORE_LIMIT } from "./risk-rules.ts";
import type { RiskFactor, RiskInput, RiskResult } from "./risk-types.ts";

const MINUTE_MS = 60_000;

function applyScoreLimit(factors: readonly RiskFactor[]): RiskFactor[] {
  let remaining = RISK_SCORE_LIMIT;
  return factors.flatMap((factor) => {
    if (remaining <= 0) return [];
    const appliedScore = Math.min(factor.score, remaining);
    remaining -= appliedScore;
    return [appliedScore === factor.score ? factor : { ...factor, score: appliedScore }];
  });
}

function elapsedMinutes(from: string | null | undefined, to: string): number | null {
  if (!from) return null;
  const fromTime = Date.parse(from);
  const toTime = Date.parse(to);
  if (!Number.isFinite(fromTime) || !Number.isFinite(toTime) || toTime < fromTime) return null;
  return (toTime - fromTime) / MINUTE_MS;
}

function isPast(timestamp: string | null | undefined, assessedAt: string): boolean {
  if (!timestamp) return false;
  const targetTime = Date.parse(timestamp);
  const assessedTime = Date.parse(assessedAt);
  return Number.isFinite(targetTime) && Number.isFinite(assessedTime) && assessedTime > targetTime;
}

function hasStartedWork(startedAt: string | null | undefined, assessedAt: string): boolean {
  if (!startedAt) return false;
  const startedTime = Date.parse(startedAt);
  const assessedTime = Date.parse(assessedAt);
  return Number.isFinite(startedTime) && Number.isFinite(assessedTime) && startedTime <= assessedTime;
}

function hasActiveWorkSession(input: RiskInput): boolean {
  return input.workSessionStatus === "active" && !input.workEndedAt && hasStartedWork(input.workStartedAt, input.assessedAt);
}

function isAtOrAfter(timestamp: string | null | undefined, lowerBound: string | null | undefined): boolean {
  if (!timestamp || !lowerBound) return false;
  const timestampTime = Date.parse(timestamp);
  const lowerBoundTime = Date.parse(lowerBound);
  return Number.isFinite(timestampTime) && Number.isFinite(lowerBoundTime) && timestampTime >= lowerBoundTime;
}

function evaluateInactivity(input: RiskInput): RiskFactor | null {
  if (!hasActiveWorkSession(input) || !isAtOrAfter(input.lastMovementAt, input.workStartedAt)) return null;
  const minutes = elapsedMinutes(input.lastMovementAt, input.assessedAt);
  if (minutes === null) return null;
  if (minutes >= 60) return createFactor("prolonged_inactivity", "activity", 35, `마지막 움직임 이후 ${Math.floor(minutes)}분 경과`);
  if (minutes >= 30) return createFactor("prolonged_inactivity", "activity", 20, `마지막 움직임 이후 ${Math.floor(minutes)}분 경과`);
  return null;
}

function communicationDelayMinutes(input: RiskInput): number | null {
  if (typeof input.communicationDelayMinutes === "number" && Number.isFinite(input.communicationDelayMinutes)) {
    return input.communicationDelayMinutes >= 0 ? input.communicationDelayMinutes : null;
  }
  return elapsedMinutes(input.lastCommunicationAt, input.assessedAt);
}

function evaluateWeatherAlert(input: RiskInput): RiskFactor | null {
  if (input.weatherAlert === "wave_warning") return createFactor("wave_warning", "weather", 45, "풍랑경보 발효");
  if (input.weatherAlert === "wave_advisory") return createFactor("wave_advisory", "weather", 25, "풍랑주의보 발효");
  return null;
}

function evaluateWind(input: RiskInput): RiskFactor | null {
  const windSpeed = highestFiniteValue(input.windSpeedMps, input.maxWindSpeedMps);
  if (windSpeed === null) return null;
  if (windSpeed >= 10) return createFactor("strong_wind", "weather", 25, `최대 풍속 ${windSpeed.toFixed(1)}m/s`);
  if (windSpeed >= 8) return createFactor("strong_wind", "weather", 15, `최대 풍속 ${windSpeed.toFixed(1)}m/s`);
  return null;
}

function evaluateWave(input: RiskInput): RiskFactor | null {
  const waveHeight = highestFiniteValue(input.waveHeightM, input.maxWaveHeightM);
  if (waveHeight === null) return null;
  if (waveHeight >= 2) return createFactor("high_wave", "weather", 40, `최대 파고 ${waveHeight.toFixed(1)}m`);
  if (waveHeight >= 1.5) return createFactor("high_wave", "weather", 25, `최대 파고 ${waveHeight.toFixed(1)}m`);
  return null;
}

export function calculateRisk(input: RiskInput): RiskResult {
  const factors: RiskFactor[] = [];
  const inactivity = evaluateInactivity(input);
  const weatherAlert = evaluateWeatherAlert(input);
  const wind = evaluateWind(input);
  const wave = evaluateWave(input);
  const activeWorkSession = hasActiveWorkSession(input);
  const hasCommunicationDuringSession = isAtOrAfter(input.lastCommunicationAt, input.workStartedAt);
  const communicationDelay = activeWorkSession && input.hasAssignedDevice === true && hasCommunicationDuringSession
    ? communicationDelayMinutes(input)
    : null;

  if (inactivity) factors.push(inactivity);
  if (input.isInDangerZone === true) factors.push(createFactor("danger_zone_entry", "location", 30, "지정 위험구역 진입"));
  if (input.communicationStatus === "offline") factors.push(createFactor("communication_lost", "device", 20, "장치 통신 끊김"));
  else if (communicationDelay !== null && communicationDelay >= 10) {
    factors.push(createFactor("communication_delayed", "device", communicationDelay >= 30 ? 20 : 10, `마지막 통신 후 ${Math.floor(communicationDelay)}분 경과`));
  }
  if (input.emergencyButton === true) factors.push(createFactor("emergency_button", "device", 60, "긴급 버튼 신호"));
  if (typeof input.batteryLevel === "number" && input.batteryLevel <= 20) {
    factors.push(createFactor("low_battery", "device", input.batteryLevel <= 10 ? 20 : 10, `배터리 ${input.batteryLevel}%`));
  }
  if (typeof input.speedKmh === "number" && input.speedKmh >= 15) {
    factors.push(createFactor("abnormal_speed", "activity", 15, `비정상 이동속도 ${input.speedKmh.toFixed(1)}km/h`));
  }
  if (
    activeWorkSession &&
    isPast(input.plannedWorkEndAt, input.assessedAt)
  ) {
    factors.push(createFactor("work_overtime", "work", 15, "작업 예정 종료시간 초과"));
  }
  if (weatherAlert) factors.push(weatherAlert);
  if (wind) factors.push(wind);
  if (wave) factors.push(wave);

  if (typeof input.currentSpeedCms === "number" && Number.isFinite(input.currentSpeedCms) && input.currentSpeedCms >= 50) {
    factors.push(createFactor("fast_current", "ocean", 20, `유속 ${input.currentSpeedCms.toFixed(0)}cm/s`));
  }
  if (typeof input.waterTemperatureC === "number" && Number.isFinite(input.waterTemperatureC) && input.waterTemperatureC <= 12) {
    factors.push(createFactor("low_water_temperature", "ocean", 20, `저수온 ${input.waterTemperatureC.toFixed(1)}℃`));
  }
  if (typeof input.precipitationMm === "number" && Number.isFinite(input.precipitationMm) && input.precipitationMm > 0) {
    const precipitationScore = input.precipitationMm >= 10 ? 20 : input.precipitationMm >= 3 ? 10 : 5;
    factors.push(createFactor("heavy_precipitation", "weather", precipitationScore, `단기예보 강수 ${input.precipitationMm.toFixed(1)}mm`));
  } else if (typeof input.precipitationProbability === "number" && input.precipitationProbability >= 70) {
    factors.push(createFactor("heavy_precipitation", "weather", 5, `단기예보 강수확률 ${input.precipitationProbability.toFixed(0)}%`));
  }

  const weatherRiskCount = [weatherAlert, wind, wave].filter((factor) => factor !== null).length;
  if (weatherRiskCount >= 2) {
    const compoundScore = weatherRiskCount === 3 ? 25 : 15;
    factors.push(createFactor("compound_weather", "weather", compoundScore, `기상특보·풍속·파고 복합위험 ${weatherRiskCount}개`));
  }

  const appliedFactors = applyScoreLimit(factors);
  const score = appliedFactors.reduce((total, factor) => total + factor.score, 0);
  return { score, level: getRiskLevel(score), factors: appliedFactors };
}
