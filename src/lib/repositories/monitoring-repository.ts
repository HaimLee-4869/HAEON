import type { MonitoringUser } from "@/types/monitoring";
import type { MarineEnvironment, RiskAlert, RiskMarker } from "@/types/risk";

export type MonitoringSnapshot = {
  users: readonly MonitoringUser[];
  organizations: readonly OrganizationSummary[];
  alerts: readonly AlertSummary[];
  devices: readonly DeviceSummary[];
};

export type OrganizationSummary = { id: string; name: string; region: string; type: string };
export type DeviceSummary = { id: string; code: string; type: string; status: string; batteryLevel: number | null; assignedUserId: string | null; lastCommunicatedAt: string | null };
export type AlertSummary = { id: string; title: string; message: string; severity: string; status: string; occurredAt: string; acknowledgedAt: string | null; responseStartedAt: string | null; resolvedAt: string | null; assignedProfileId: string | null; userId: string | null; deviceId: string | null };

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
