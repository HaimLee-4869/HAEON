import type { MapPosition, MonitoringStatus } from "@/types/monitoring";
import type { RiskInput } from "@/domain/risk/risk-types";

export type RiskTarget = "이용자" | "어선" | "해녀";
export type RiskRegion = "제주 북부" | "제주 동부" | "제주 남부" | "제주 서부";
export type RiskLevel = "안전" | "주의" | "경고" | "위험";
export type RiskSummaryLabel = "안전" | "주의" | "경고" | "높음";
export type RiskTone = "red" | "orange" | "blue";
export type RiskIconName = "alert" | "weather" | "idle" | "safe" | "update";

export type RiskMarker = {
  id: string;
  target: RiskTarget;
  region: RiskRegion;
  level: RiskLevel;
  status: MonitoringStatus;
  position: MapPosition;
  latitude: number;
  longitude: number;
  score?: number;
  calculatedAt?: string;
  warning?: boolean;
};

export type MapCoordinate = { latitude: number; longitude: number };
export type RiskCoastSegment = { level: RiskLevel; path: MapCoordinate[] };
export type BuoyLocation = MapCoordinate & { id: string };

export type MarineEnvironment = {
  weather: string;
  waveHeight: string;
  waterTemperature: string;
  current: string;
  windSpeed: string;
};

export type RiskSummary = {
  score: number;
  label: RiskSummaryLabel;
  description: string;
  factors: readonly string[];
};

export type RiskAlert = {
  id: string;
  title: string;
  time: string;
  lines: string[];
  tone: RiskTone;
  icon: RiskIconName;
  markerId?: string;
  riskInput: RiskInput;
  environment: MarineEnvironment;
};
