import type { MonitoringUser } from "@/types/monitoring";
import type { MarineEnvironment, RiskAlert, RiskMarker } from "@/types/risk";

export type MonitoringSnapshot = {
  users: readonly MonitoringUser[];
};

export type RiskSnapshot = {
  alerts: readonly RiskAlert[];
  markers: readonly RiskMarker[];
  environment: MarineEnvironment;
  updatedAtLabel: string;
};

export interface MonitoringRepository {
  getMonitoringSnapshot(): Promise<MonitoringSnapshot>;
}

export interface RiskRepository {
  getRiskSnapshot(): Promise<RiskSnapshot>;
}
