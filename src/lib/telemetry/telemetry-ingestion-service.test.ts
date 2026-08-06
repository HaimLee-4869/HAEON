import { describe, expect, it } from "vitest";
import { MockTelemetryDbAdapter } from "./mock-telemetry-db-adapter";
import { TelemetryIngestionService } from "./telemetry-ingestion-service";

const sample = {
  deviceCode: "TW-JEJU-0001",
  userCode: "USER-0001",
  latitude: 33.2456,
  longitude: 126.5632,
  speedKmh: 4.2,
  batteryLevel: 86,
  signalStrength: -72,
  activityStatus: "MOVING",
  emergencyButton: false,
  measuredAt: "2026-08-06T00:00:00.000Z",
  sequenceNumber: 1000,
} as const;

describe("TelemetryIngestionService", () => {
  it("persists normalized telemetry, risk output, and the original payload", async () => {
    const db = new MockTelemetryDbAdapter();
    const service = new TelemetryIngestionService(db);
    const raw = { ...sample, speedKmh: undefined, signalStrength: null };

    const result = await service.ingest(raw);

    expect(result.status).toBe("accepted");
    if (result.status !== "accepted") throw new Error("Expected accepted telemetry");
    expect(result.warnings.map(({ field }) => field)).toEqual(["speedKmh", "signalStrength"]);
    expect(db.getAccepted(sample.deviceCode)[0]).toMatchObject({
      telemetry: { speedKmh: null, signalStrength: null },
      rawPayload: raw,
      risk: { score: 0, level: "safe" },
    });
  });

  it("handles idempotent duplicates, sequence conflicts, stale data, and gaps", async () => {
    const service = new TelemetryIngestionService(new MockTelemetryDbAdapter());

    expect((await service.ingest(sample)).status).toBe("accepted");
    expect((await service.ingest({ ...sample })).status).toBe("duplicate");
    expect((await service.ingest({ ...sample, latitude: 33.25 })).status).toBe("conflict");

    const gap = await service.ingest({
      ...sample,
      sequenceNumber: 1003,
      measuredAt: "2026-08-06T00:03:00.000Z",
    });
    expect(gap).toMatchObject({
      status: "accepted",
      missingSequenceNumbers: [1001, 1002],
    });

    const stale = await service.ingest({
      ...sample,
      sequenceNumber: 1002,
      measuredAt: "2026-08-06T00:04:00.000Z",
    });
    expect(stale).toEqual({
      status: "stale",
      sequenceNumber: 1002,
      latestSequenceNumber: 1003,
    });
  });

  it("rejects required missing data without persisting", async () => {
    const db = new MockTelemetryDbAdapter();
    const service = new TelemetryIngestionService(db);

    const result = await service.ingest({ ...sample, latitude: undefined });

    expect(result.status).toBe("invalid");
    expect(db.getAccepted()).toHaveLength(0);
  });

  it("prepares risk and emergency alerts only for newly accepted telemetry", async () => {
    const db = new MockTelemetryDbAdapter();
    const service = new TelemetryIngestionService(db);
    const danger = {
      ...sample,
      activityStatus: "DANGER_ZONE",
      emergencyButton: true,
    } as const;

    const result = await service.ingest(danger);
    const duplicate = await service.ingest(danger);

    expect(result).toMatchObject({
      status: "accepted",
      risk: { score: 30, level: "caution" },
      alertsCreated: 2,
    });
    expect(duplicate.status).toBe("duplicate");
    expect(db.getAccepted()[0]?.alerts.map(({ type }) => type)).toEqual([
      "emergency_button",
      "telemetry_risk",
    ]);
  });
});
