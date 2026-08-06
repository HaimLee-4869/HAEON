import type {
  TelemetryDbAdapter,
  TelemetryPersistenceInput,
  TelemetryPersistenceResult,
} from "./telemetry-ingestion-types";

type StoredTelemetry = TelemetryPersistenceInput & { fingerprint: string };

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export class MockTelemetryDbAdapter implements TelemetryDbAdapter {
  private readonly byDevice = new Map<string, Map<number, StoredTelemetry>>();

  async persist(input: TelemetryPersistenceInput): Promise<TelemetryPersistenceResult> {
    const { deviceCode, sequenceNumber } = input.telemetry;
    const entries = this.byDevice.get(deviceCode) ?? new Map<number, StoredTelemetry>();
    const fingerprint = stableJson(input.rawPayload);
    const existing = entries.get(sequenceNumber);

    if (existing) {
      return existing.fingerprint === fingerprint
        ? { status: "duplicate" }
        : { status: "conflict" };
    }

    const latestSequenceNumber = entries.size === 0
      ? null
      : Math.max(...entries.keys());
    if (latestSequenceNumber !== null && sequenceNumber < latestSequenceNumber) {
      return { status: "stale", latestSequenceNumber };
    }

    const missingSequenceNumbers = latestSequenceNumber === null
      ? []
      : Array.from(
          { length: Math.max(0, sequenceNumber - latestSequenceNumber - 1) },
          (_, index) => latestSequenceNumber + index + 1,
        );

    entries.set(sequenceNumber, { ...input, fingerprint });
    this.byDevice.set(deviceCode, entries);
    return { status: "accepted", missingSequenceNumbers };
  }

  getAccepted(deviceCode?: string): readonly TelemetryPersistenceInput[] {
    const deviceEntries = deviceCode
      ? [this.byDevice.get(deviceCode)]
      : [...this.byDevice.values()];
    return deviceEntries
      .filter((entries): entries is Map<number, StoredTelemetry> => entries !== undefined)
      .flatMap((entries) => [...entries.values()])
      .map((input): TelemetryPersistenceInput => input);
  }
}
