import "server-only";

import type { TelemetryDbAdapter } from "./telemetry-ingestion-types";
import { MockTelemetryDbAdapter } from "./mock-telemetry-db-adapter";
import { SupabaseTelemetryDbAdapter } from "./supabase-telemetry-db-adapter";

export function createTelemetryDbAdapter(
  mode = process.env.TELEMETRY_STORAGE_MODE,
): TelemetryDbAdapter {
  if (mode === undefined || mode === "" || mode === "mock") {
    return new MockTelemetryDbAdapter();
  }
  if (mode === "supabase") return new SupabaseTelemetryDbAdapter();
  throw new Error("TELEMETRY_STORAGE_MODE must be either 'mock' or 'supabase'.");
}
