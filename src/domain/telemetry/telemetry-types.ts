export const ACTIVITY_STATUSES = [
  "MOVING",
  "STATIONARY",
  "DANGER_ZONE",
  "UNKNOWN",
] as const;

export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export interface TelemetryPayload {
  deviceCode: string;
  userCode: string;
  latitude: number;
  longitude: number;
  speedKmh: number | null;
  batteryLevel: number | null;
  signalStrength: number | null;
  activityStatus: ActivityStatus;
  emergencyButton: boolean;
  measuredAt: string;
  sequenceNumber: number;
}

export type TelemetryScenario =
  | "normal-movement"
  | "long-stationary"
  | "danger-zone-entry"
  | "communication-loss"
  | "low-battery";

export interface TelemetryValidationIssue {
  field: keyof TelemetryPayload | "payload";
  code: "MISSING" | "INVALID_TYPE" | "OUT_OF_RANGE" | "INVALID_VALUE";
  message: string;
}

export type TelemetryValidationResult =
  | {
      success: true;
      data: TelemetryPayload;
      warnings: TelemetryValidationIssue[];
    }
  | {
      success: false;
      errors: TelemetryValidationIssue[];
      warnings: TelemetryValidationIssue[];
    };

export interface TelemetryGenerationOptions {
  deviceCode?: string;
  userCode?: string;
  startAt?: Date | string;
  startSequence?: number;
  intervalSeconds?: number;
}
