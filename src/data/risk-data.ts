import type { BuoyLocation, MarineEnvironment, RiskAlert, RiskCoastSegment, RiskMarker } from "@/types/risk";

export const defaultEnvironment: MarineEnvironment = { weather: "풍랑주의보", waveHeight: "2.5 m", waterTemperature: "18.3 ℃", current: "1.2 knot", windSpeed: "8.4 m/s" };

export const riskAlerts: RiskAlert[] = [
  { id: "zone-entry", title: "위험구역 접근 경고", time: "10:25", lines: ["사용자 : AMA-0321 (해녀)", "위치 : 제주 서귀포시 표선면 해안가"], tone: "red", icon: "alert", markerId: "risk-ama-0321", riskInput: { assessedAt: "2026-08-06T10:30:00+09:00", position: { latitude: 33.235, longitude: 126.82 }, activityStatus: "working", lastMovementAt: "2026-08-06T10:25:00+09:00", workStartedAt: "2026-08-06T07:35:00+09:00", plannedWorkEndAt: "2026-08-06T11:30:00+09:00", weatherAlert: "wave_advisory", windSpeedMps: 8.4, maxWindSpeedMps: 9.1, waveHeightM: 2.5, maxWaveHeightM: 2.7, currentSpeedCms: 62, waterTemperatureC: 18.3, tideLevelCm: 178, nextHighTideAt: "2026-08-06T11:12:00+09:00", communicationStatus: "online", isInDangerZone: true }, environment: defaultEnvironment },
  { id: "weather", title: "기상 악화 경고", time: "10:18", lines: ["지역 : 제주 남부 연안", "내용 : 풍랑주의보, 파도 높음"], tone: "orange", icon: "weather", markerId: "risk-south-vessel", riskInput: { assessedAt: "2026-08-06T10:30:00+09:00", position: { latitude: 33.17, longitude: 126.61 }, activityStatus: "moving", lastMovementAt: "2026-08-06T10:28:00+09:00", workStartedAt: "2026-08-06T08:00:00+09:00", plannedWorkEndAt: "2026-08-06T12:00:00+09:00", weatherAlert: "wave_warning", windSpeedMps: 10.2, maxWindSpeedMps: 12.4, waveHeightM: 3.1, maxWaveHeightM: 3.5, currentSpeedCms: 72, waterTemperatureC: 18.1, tideLevelCm: 185, nextHighTideAt: "2026-08-06T11:12:00+09:00", communicationStatus: "online", isInDangerZone: false }, environment: { weather: "풍랑경보", waveHeight: "3.1 m", waterTemperature: "18.1 ℃", current: "1.4 knot", windSpeed: "10.2 m/s" } },
  { id: "idle", title: "장시간 활동 없음", time: "10:10", lines: ["사용자 : AMA-0178 (어업인)", "마지막 활동 : 30분 전"], tone: "red", icon: "idle", markerId: "risk-ama-0178", riskInput: { assessedAt: "2026-08-06T10:30:00+09:00", position: { latitude: 33.22, longitude: 126.25 }, activityStatus: "idle", lastMovementAt: "2026-08-06T09:55:00+09:00", workStartedAt: "2026-08-06T07:30:00+09:00", plannedWorkEndAt: "2026-08-06T11:00:00+09:00", weatherAlert: "none", windSpeedMps: 7.6, maxWindSpeedMps: 7.9, waveHeightM: 2.2, maxWaveHeightM: 2.3, currentSpeedCms: 44, waterTemperatureC: 18.4, tideLevelCm: 154, nextHighTideAt: "2026-08-06T11:12:00+09:00", communicationStatus: "online", isInDangerZone: false }, environment: { weather: "구름 많음", waveHeight: "2.2 m", waterTemperature: "18.4 ℃", current: "1.1 knot", windSpeed: "7.6 m/s" } },
  { id: "safe-zone", title: "안전지역 이동 완료", time: "09:58", lines: ["사용자 : AMA-0456 (어업인)", "위치 : 제주 제주시 구좌읍"], tone: "blue", icon: "safe", markerId: "risk-ama-0456", riskInput: { assessedAt: "2026-08-06T10:30:00+09:00", position: { latitude: 33.39, longitude: 126.91 }, activityStatus: "returned_safe_zone", lastMovementAt: "2026-08-06T10:27:00+09:00", workStartedAt: "2026-08-06T06:45:00+09:00", plannedWorkEndAt: "2026-08-06T11:00:00+09:00", weatherAlert: "none", windSpeedMps: 3.2, maxWindSpeedMps: 4.8, waveHeightM: 0.8, maxWaveHeightM: 1.0, currentSpeedCms: 28, waterTemperatureC: 18.7, tideLevelCm: 140, nextHighTideAt: "2026-08-06T11:12:00+09:00", communicationStatus: "online", isInDangerZone: false }, environment: { weather: "맑음", waveHeight: "0.8 m", waterTemperature: "18.7 ℃", current: "0.6 knot", windSpeed: "3.2 m/s" } },
  { id: "prediction-update", title: "AI 위험 예측 업데이트", time: "09:45", lines: ["내용 : 오후 시간대 위험도 상승 예상", "대상 지역 : 제주 동부 연안"], tone: "blue", icon: "update", markerId: "risk-east-haenyeo", riskInput: { assessedAt: "2026-08-06T10:30:00+09:00", position: { latitude: 33.505, longitude: 126.84 }, activityStatus: "diving", lastMovementAt: "2026-08-06T10:24:00+09:00", workStartedAt: "2026-08-06T07:55:00+09:00", plannedWorkEndAt: "2026-08-06T11:30:00+09:00", weatherAlert: "none", windSpeedMps: 7.1, maxWindSpeedMps: 7.8, waveHeightM: 1.9, maxWaveHeightM: 1.9, currentSpeedCms: 48, waterTemperatureC: 18.3, tideLevelCm: 166, nextHighTideAt: "2026-08-06T11:12:00+09:00", communicationStatus: "online", isInDangerZone: false }, environment: { weather: "강풍주의", waveHeight: "1.9 m", waterTemperature: "18.3 ℃", current: "1.0 knot", windSpeed: "7.1 m/s" } },
];

export const riskMarkers: RiskMarker[] = [
  { id: "risk-north-user", target: "이용자", region: "제주 북부", level: "안전", status: "safe", position: { left: 28, top: 27 }, latitude: 33.555, longitude: 126.405 },
  { id: "risk-east-haenyeo", target: "해녀", region: "제주 동부", level: "주의", status: "caution", position: { left: 67, top: 29 }, latitude: 33.505, longitude: 126.84 },
  { id: "risk-ama-0456", target: "이용자", region: "제주 동부", level: "안전", status: "safe", position: { left: 74, top: 45 }, latitude: 33.39, longitude: 126.91 },
  { id: "risk-ama-0321", target: "해녀", region: "제주 남부", level: "위험", status: "danger", position: { left: 79, top: 59 }, latitude: 33.235, longitude: 126.82, warning: true },
  { id: "risk-south-vessel", target: "어선", region: "제주 남부", level: "위험", status: "danger", position: { left: 68, top: 76 }, latitude: 33.17, longitude: 126.61, warning: true },
  { id: "risk-ama-0178", target: "어선", region: "제주 서부", level: "경고", status: "warning", position: { left: 31, top: 76 }, latitude: 33.22, longitude: 126.25, warning: true },
  { id: "risk-west-user", target: "이용자", region: "제주 서부", level: "안전", status: "safe", position: { left: 22, top: 57 }, latitude: 33.34, longitude: 126.16 },
];

export const buoyLocations: BuoyLocation[] = [
  { id: "buoy-northwest", latitude: 33.62, longitude: 126.19 },
  { id: "buoy-east", latitude: 33.48, longitude: 127.0 },
  { id: "buoy-southwest", latitude: 33.12, longitude: 126.21 },
];

export const riskCoastSegments: RiskCoastSegment[] = [
  { level: "안전", path: [{ latitude: 33.55, longitude: 126.14 }, { latitude: 33.61, longitude: 126.38 }, { latitude: 33.6, longitude: 126.58 }] },
  { level: "주의", path: [{ latitude: 33.6, longitude: 126.58 }, { latitude: 33.56, longitude: 126.82 }, { latitude: 33.46, longitude: 126.96 }] },
  { level: "경고", path: [{ latitude: 33.46, longitude: 126.96 }, { latitude: 33.32, longitude: 127.0 }] },
  { level: "위험", path: [{ latitude: 33.32, longitude: 127.0 }, { latitude: 33.15, longitude: 126.78 }, { latitude: 33.1, longitude: 126.5 }, { latitude: 33.16, longitude: 126.25 }] },
  { level: "안전", path: [{ latitude: 33.16, longitude: 126.25 }, { latitude: 33.3, longitude: 126.08 }, { latitude: 33.48, longitude: 126.08 }] },
];

export const targetFilters = ["전체", "이용자", "어선", "해녀"] as const;
export const regionFilters = ["전체 지역", "제주 북부", "제주 동부", "제주 남부", "제주 서부"] as const;
export const levelFilters = ["전체 위험도", "안전", "주의", "경고", "위험"] as const;
export const connectionRows = [
  { label: "전체 연결 장치", value: "128대", tone: "" },
  { label: "온라인 장치", value: "116대 (90.6%)", tone: "safe" },
  { label: "통신 없음", value: "12대 (9.4%)", tone: "offline" },
] as const;
export const riskUpdateTime = "업데이트 10:30 AM";
