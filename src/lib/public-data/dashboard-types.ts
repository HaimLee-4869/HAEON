import type { RiskInput, WeatherAlert } from "@/domain/risk/risk-types";
import type { NormalizedPublicDataResponse, PublicDataService } from "./types";

export type PublicDataLoadStatus = "loading" | "fresh" | "stale" | "error";

export type PublicDataSnapshot = Partial<Record<PublicDataService, NormalizedPublicDataResponse>>;

export type PublicDataIssue = {
  service: PublicDataService;
  code: string;
  message: string;
};

export type TideEvent = { type: "high" | "low"; at: string; levelCm: number | null };

export type MarineDashboardData = {
  weatherAlert: WeatherAlert;
  weatherAlertTitle: string;
  windSpeedMps: number | null;
  maxWindSpeedMps: number | null;
  waveHeightM: number | null;
  maxWaveHeightM: number | null;
  wavePeriodSeconds: number | null;
  waterTemperatureC: number | null;
  currentDirectionDegrees: number | null;
  currentSpeedCms: number | null;
  tideLevelCm: number | null;
  nextTides: TideEvent[];
  marineForecast: string;
  precipitationMm: number | null;
  precipitationProbability: number | null;
  precipitationType: string | null;
  windSource: "ocean-observation" | "short-term-forecast" | null;
  observedAt: string | null;
  updatedAt: string;
};

export type PublicDataViewModel = {
  marine: MarineDashboardData;
  riskInput: RiskInput;
};
