export type TelemetryStorageErrorCode =
  | "UNKNOWN_DEVICE"
  | "UNASSIGNED_DEVICE"
  | "USER_MISMATCH"
  | "STORAGE_UNAVAILABLE";

export class TelemetryStorageError extends Error {
  constructor(
    public readonly code: TelemetryStorageErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "TelemetryStorageError";
  }
}
