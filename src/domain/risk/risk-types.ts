export type RiskLevel = "safe" | "caution" | "warning" | "danger";
export type WeatherAlert = "none" | "wave_advisory" | "wave_warning";
export type DeviceCommunicationStatus = "online" | "offline" | "maintenance" | "unknown";
export type WorkSessionStatus = "scheduled" | "active" | "completed" | "cancelled";

export type RiskPosition = {
  latitude: number;
  longitude: number;
};

export type RiskInput = {
  assessedAt: string;
  position?: RiskPosition | null;
  activityStatus?: string | null;
  lastMovementAt?: string | null;
  workStartedAt?: string | null;
  plannedWorkEndAt?: string | null;
  workEndedAt?: string | null;
  workSessionStatus?: WorkSessionStatus | null;
  weatherAlert?: WeatherAlert | null;
  windSpeedMps?: number | null;
  maxWindSpeedMps?: number | null;
  waveHeightM?: number | null;
  maxWaveHeightM?: number | null;
  currentSpeedCms?: number | null;
  waterTemperatureC?: number | null;
  tideLevelCm?: number | null;
  nextHighTideAt?: string | null;
  communicationStatus?: DeviceCommunicationStatus | null;
  hasAssignedDevice?: boolean | null;
  isInDangerZone?: boolean | null;
  precipitationMm?: number | null;
  precipitationProbability?: number | null;
  batteryLevel?: number | null;
  emergencyButton?: boolean | null;
  speedKmh?: number | null;
  communicationDelayMinutes?: number | null;
  lastCommunicationAt?: string | null;
};

export type RiskFactorCode =
  | "prolonged_inactivity"
  | "danger_zone_entry"
  | "communication_lost"
  | "work_overtime"
  | "wave_advisory"
  | "wave_warning"
  | "strong_wind"
  | "high_wave"
  | "fast_current"
  | "low_water_temperature"
  | "compound_weather"
  | "heavy_precipitation"
  | "low_battery"
  | "emergency_button"
  | "abnormal_speed"
  | "communication_delayed";

export type RiskFactorCategory = "activity" | "location" | "device" | "work" | "weather" | "ocean";

export type RiskFactor = {
  code: RiskFactorCode;
  category: RiskFactorCategory;
  score: number;
  description: string;
};

export type RiskResult = {
  score: number;
  level: RiskLevel;
  factors: readonly RiskFactor[];
};
