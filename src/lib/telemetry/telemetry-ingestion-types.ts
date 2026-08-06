import type { RiskResult } from "@/domain/risk/risk-types";
import type {
  TelemetryPayload,
  TelemetryValidationIssue,
} from "@/domain/telemetry/telemetry-types";

export type TelemetryAlertDraft = {
  type: "emergency_button" | "telemetry_risk";
  severity: "caution" | "warning" | "danger";
  title: string;
  message: string;
  occurredAt: string;
};

export type TelemetryPersistenceInput = {
  telemetry: TelemetryPayload;
  rawPayload: Record<string, unknown>;
  risk: RiskResult;
  alerts: readonly TelemetryAlertDraft[];
  warnings: readonly TelemetryValidationIssue[];
};

export type TelemetryPersistenceResult =
  | { status: "accepted"; missingSequenceNumbers: readonly number[] }
  | { status: "duplicate" }
  | { status: "conflict" }
  | { status: "stale"; latestSequenceNumber: number };

export interface TelemetryDbAdapter {
  persist(input: TelemetryPersistenceInput): Promise<TelemetryPersistenceResult>;
}

export type TelemetryIngestionResult =
  | {
      status: "accepted";
      sequenceNumber: number;
      missingSequenceNumbers: readonly number[];
      warnings: readonly TelemetryValidationIssue[];
      risk: RiskResult;
      alertsCreated: number;
    }
  | { status: "duplicate"; sequenceNumber: number }
  | { status: "conflict"; sequenceNumber: number }
  | { status: "stale"; sequenceNumber: number; latestSequenceNumber: number }
  | {
      status: "invalid";
      errors: readonly TelemetryValidationIssue[];
      warnings: readonly TelemetryValidationIssue[];
    };
