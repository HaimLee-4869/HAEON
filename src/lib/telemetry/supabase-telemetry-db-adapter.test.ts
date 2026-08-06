import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Database } from "@/types/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTelemetryDbAdapter } from "./telemetry-adapter-factory";
import { MockTelemetryDbAdapter } from "./mock-telemetry-db-adapter";
import { SupabaseTelemetryDbAdapter } from "./supabase-telemetry-db-adapter";

const input = {
  telemetry: {
    deviceCode: "TW-JEJU-0001", userCode: "USER-0001",
    latitude: 33.2456, longitude: 126.5632, speedKmh: 4.2,
    batteryLevel: 86, signalStrength: -72, activityStatus: "MOVING" as const,
    emergencyButton: false, measuredAt: "2026-08-06T00:00:00.000Z",
    sequenceNumber: 1003,
  },
  rawPayload: { trace: "unit-test" },
  risk: { score: 0, level: "safe" as const, factors: [] },
  alerts: [],
  warnings: [],
};

function client(result: unknown, error: { message: string } | null = null) {
  return { rpc: vi.fn().mockResolvedValue({ data: result, error }) } as unknown as SupabaseClient<Database>;
}

describe("SupabaseTelemetryDbAdapter", () => {
  it("maps accepted RPC output and passes all persistence data", async () => {
    const db = client({ status: "accepted", missingSequenceNumbers: [1001, 1002] });
    const result = await new SupabaseTelemetryDbAdapter(db).persist(input);

    expect(result).toEqual({ status: "accepted", missingSequenceNumbers: [1001, 1002] });
    expect(db.rpc).toHaveBeenCalledWith("ingest_telemetry", expect.objectContaining({
      p_device_code: "TW-JEJU-0001",
      p_raw_payload: input.rawPayload,
      p_sequence_number: 1003,
    }));
  });

  it.each([
    [{ status: "duplicate" }, { status: "duplicate" }],
    [{ status: "conflict" }, { status: "conflict" }],
    [{ status: "stale", latestSequenceNumber: 1005 }, { status: "stale", latestSequenceNumber: 1005 }],
  ])("maps sequence result %#", async (rpcResult, expected) => {
    await expect(new SupabaseTelemetryDbAdapter(client(rpcResult)).persist(input)).resolves.toEqual(expected);
  });

  it.each(["UNKNOWN_DEVICE", "UNASSIGNED_DEVICE", "USER_MISMATCH"])(
    "preserves the safe domain error %s",
    async (message) => {
      await expect(new SupabaseTelemetryDbAdapter(client(null, { message })).persist(input))
        .rejects.toMatchObject({ code: message });
    },
  );

  it("hides database error details", async () => {
    const promise = new SupabaseTelemetryDbAdapter(client(null, { message: "secret detail" })).persist(input);
    await expect(promise).rejects.toEqual(expect.objectContaining({
      code: "STORAGE_UNAVAILABLE",
      message: "Supabase telemetry storage failed",
    }));
  });
});

describe("telemetry adapter configuration", () => {
  it("defaults safely to mock and rejects unknown modes", () => {
    expect(createTelemetryDbAdapter(undefined)).toBeInstanceOf(MockTelemetryDbAdapter);
    expect(createTelemetryDbAdapter("mock")).toBeInstanceOf(MockTelemetryDbAdapter);
    expect(() => createTelemetryDbAdapter("invalid")).toThrow("TELEMETRY_STORAGE_MODE");
  });

  it("fails clearly when the server-only secret is absent", () => {
    const previous = process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    try {
      expect(() => createAdminClient()).toThrow("Missing SUPABASE_SECRET_KEY");
    } finally {
      if (previous === undefined) delete process.env.SUPABASE_SECRET_KEY;
      else process.env.SUPABASE_SECRET_KEY = previous;
    }
  });
});
