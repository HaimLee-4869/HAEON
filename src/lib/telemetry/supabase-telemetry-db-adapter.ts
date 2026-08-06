import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Json } from "@/types/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  TelemetryDbAdapter,
  TelemetryPersistenceInput,
  TelemetryPersistenceResult,
} from "./telemetry-ingestion-types";
import { TelemetryStorageError } from "./telemetry-storage-error";

type RpcResult = {
  status: "accepted" | "duplicate" | "conflict" | "stale";
  latestSequenceNumber?: number;
  missingSequenceNumbers?: number[];
};

const ERROR_CODES = new Set(["UNKNOWN_DEVICE", "UNASSIGNED_DEVICE", "USER_MISMATCH"]);

export class SupabaseTelemetryDbAdapter implements TelemetryDbAdapter {
  constructor(
    private readonly client: SupabaseClient<Database> = createAdminClient(),
  ) {}

  async persist(input: TelemetryPersistenceInput): Promise<TelemetryPersistenceResult> {
    const { telemetry, risk, alerts } = input;
    const { data, error } = await this.client.rpc("ingest_telemetry", {
      p_device_code: telemetry.deviceCode,
      p_user_code: telemetry.userCode,
      p_latitude: telemetry.latitude,
      p_longitude: telemetry.longitude,
      p_speed_kmh: telemetry.speedKmh,
      p_battery_level: telemetry.batteryLevel,
      p_signal_strength: telemetry.signalStrength,
      p_activity_status: telemetry.activityStatus,
      p_emergency_button: telemetry.emergencyButton,
      p_measured_at: telemetry.measuredAt,
      p_sequence_number: telemetry.sequenceNumber,
      p_raw_payload: input.rawPayload as Json,
      p_risk_score: risk.score,
      p_risk_level: risk.level,
      p_risk_factors: { factors: risk.factors } as unknown as Json,
      p_alerts: alerts as unknown as Json,
    });

    if (error) {
      const code = ERROR_CODES.has(error.message)
        ? error.message as "UNKNOWN_DEVICE" | "UNASSIGNED_DEVICE" | "USER_MISMATCH"
        : "STORAGE_UNAVAILABLE";
      const message = code === "STORAGE_UNAVAILABLE"
        ? "Supabase telemetry storage failed"
        : error.message;
      throw new TelemetryStorageError(code, message, { cause: error });
    }

    const result = data as RpcResult;
    if (result.status === "accepted") {
      return {
        status: "accepted",
        missingSequenceNumbers: result.missingSequenceNumbers ?? [],
      };
    }
    if (result.status === "stale") {
      return {
        status: "stale",
        latestSequenceNumber: result.latestSequenceNumber ?? telemetry.sequenceNumber,
      };
    }
    return { status: result.status };
  }
}
