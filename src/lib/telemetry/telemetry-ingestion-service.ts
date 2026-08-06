import { calculateRisk } from "@/domain/risk/risk-engine";
import type { RiskResult } from "@/domain/risk/risk-types";
import { validateTelemetryPayload } from "@/domain/telemetry/telemetry-validator";
import type { TelemetryPayload } from "@/domain/telemetry/telemetry-types";
import type {
  TelemetryAlertDraft,
  TelemetryDbAdapter,
  TelemetryIngestionResult,
} from "./telemetry-ingestion-types";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function assessRisk(telemetry: TelemetryPayload): RiskResult {
  return calculateRisk({
    assessedAt: telemetry.measuredAt,
    position: {
      latitude: telemetry.latitude,
      longitude: telemetry.longitude,
    },
    activityStatus: telemetry.activityStatus,
    lastMovementAt: telemetry.activityStatus === "MOVING" ? telemetry.measuredAt : null,
    communicationStatus: "online",
    isInDangerZone: telemetry.activityStatus === "DANGER_ZONE",
    batteryLevel: telemetry.batteryLevel,
    emergencyButton: telemetry.emergencyButton,
    speedKmh: telemetry.speedKmh,
  });
}

function prepareAlerts(
  telemetry: TelemetryPayload,
  risk: RiskResult,
): readonly TelemetryAlertDraft[] {
  const alerts: TelemetryAlertDraft[] = [];
  if (telemetry.emergencyButton) {
    alerts.push({
      type: "emergency_button",
      severity: "danger",
      title: "Emergency button activated",
      message: `${telemetry.deviceCode} reported an emergency button activation.`,
      occurredAt: telemetry.measuredAt,
    });
  }
  if (risk.level === "warning" || risk.level === "danger") {
    alerts.push({
      type: "telemetry_risk",
      severity: risk.level,
      title: "Telemetry risk detected",
      message: `${risk.factors.length} risk factor(s) produced score ${risk.score}.`,
      occurredAt: telemetry.measuredAt,
    });
  }
  return alerts;
}

export class TelemetryIngestionService {
  constructor(private readonly db: TelemetryDbAdapter) {}

  async ingest(rawPayload: unknown): Promise<TelemetryIngestionResult> {
    const validation = validateTelemetryPayload(rawPayload);
    if (!validation.success) {
      return {
        status: "invalid",
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }

    // The validator only succeeds for object payloads, but keep the storage boundary explicit.
    if (!isRecord(rawPayload)) throw new Error("Validated telemetry payload was not an object");

    const risk = assessRisk(validation.data);
    const alerts = prepareAlerts(validation.data, risk);
    const persistence = await this.db.persist({
      telemetry: validation.data,
      rawPayload,
      risk,
      alerts,
      warnings: validation.warnings,
    });

    if (persistence.status === "accepted") {
      return {
        status: "accepted",
        sequenceNumber: validation.data.sequenceNumber,
        missingSequenceNumbers: persistence.missingSequenceNumbers,
        warnings: validation.warnings,
        risk,
        alertsCreated: alerts.length,
      };
    }
    if (persistence.status === "stale") {
      return {
        status: "stale",
        sequenceNumber: validation.data.sequenceNumber,
        latestSequenceNumber: persistence.latestSequenceNumber,
      };
    }
    return { status: persistence.status, sequenceNumber: validation.data.sequenceNumber };
  }
}
