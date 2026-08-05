import {
  ACTIVITY_STATUSES,
  type ActivityStatus,
  type TelemetryValidationIssue,
  type TelemetryValidationResult,
} from "./telemetry-types";

// Broad operational bounds covering Jeju Island and its immediate coastal waters.
export const JEJU_BOUNDS = {
  minLatitude: 33.1,
  maxLatitude: 33.6,
  minLongitude: 126.1,
  maxLongitude: 126.95,
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const issue = (
  field: TelemetryValidationIssue["field"],
  code: TelemetryValidationIssue["code"],
  message: string,
): TelemetryValidationIssue => ({ field, code, message });

export function validateTelemetryPayload(input: unknown): TelemetryValidationResult {
  const errors: TelemetryValidationIssue[] = [];
  const warnings: TelemetryValidationIssue[] = [];

  if (!isRecord(input)) {
    return {
      success: false,
      errors: [issue("payload", "INVALID_TYPE", "payload must be a JSON object")],
      warnings,
    };
  }

  const requiredString = (field: "deviceCode" | "userCode") => {
    const value = input[field];
    if (value === undefined || value === null || value === "") {
      errors.push(issue(field, "MISSING", `${field} is required`));
      return "";
    }
    if (typeof value !== "string" || value.trim().length === 0 || value.length > 64) {
      errors.push(issue(field, "INVALID_VALUE", `${field} must be a non-empty string of at most 64 characters`));
      return "";
    }
    return value.trim();
  };

  const boundedNumber = (
    field: "latitude" | "longitude",
    min: number,
    max: number,
  ) => {
    const value = input[field];
    if (value === undefined || value === null) {
      errors.push(issue(field, "MISSING", `${field} is required`));
      return 0;
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors.push(issue(field, "INVALID_TYPE", `${field} must be a finite number`));
      return 0;
    }
    if (value < min || value > max) {
      errors.push(issue(field, "OUT_OF_RANGE", `${field} must be within the Jeju operating bounds`));
    }
    return value;
  };

  const nullableSensor = (
    field: "speedKmh" | "batteryLevel" | "signalStrength",
    min: number,
    max: number,
  ): number | null => {
    const value = input[field];
    if (value === undefined || value === null) {
      warnings.push(issue(field, "MISSING", `${field} was normalized to null`));
      return null;
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors.push(issue(field, "INVALID_TYPE", `${field} must be a finite number or null`));
      return null;
    }
    if (value < min || value > max) {
      errors.push(issue(field, "OUT_OF_RANGE", `${field} must be between ${min} and ${max}`));
    }
    return value;
  };

  const deviceCode = requiredString("deviceCode");
  const userCode = requiredString("userCode");
  const latitude = boundedNumber("latitude", JEJU_BOUNDS.minLatitude, JEJU_BOUNDS.maxLatitude);
  const longitude = boundedNumber("longitude", JEJU_BOUNDS.minLongitude, JEJU_BOUNDS.maxLongitude);
  const speedKmh = nullableSensor("speedKmh", 0, 100);
  const batteryLevel = nullableSensor("batteryLevel", 0, 100);
  const signalStrength = nullableSensor("signalStrength", -140, 0);

  let activityStatus: ActivityStatus = "UNKNOWN";
  if (input.activityStatus === undefined || input.activityStatus === null) {
    warnings.push(issue("activityStatus", "MISSING", "activityStatus was normalized to UNKNOWN"));
  } else if (
    typeof input.activityStatus !== "string" ||
    !ACTIVITY_STATUSES.includes(input.activityStatus as ActivityStatus)
  ) {
    errors.push(issue("activityStatus", "INVALID_VALUE", `activityStatus must be one of ${ACTIVITY_STATUSES.join(", ")}`));
  } else {
    activityStatus = input.activityStatus as ActivityStatus;
  }

  let emergencyButton = false;
  if (input.emergencyButton === undefined || input.emergencyButton === null) {
    warnings.push(issue("emergencyButton", "MISSING", "emergencyButton was normalized to false"));
  } else if (typeof input.emergencyButton !== "boolean") {
    errors.push(issue("emergencyButton", "INVALID_TYPE", "emergencyButton must be a boolean"));
  } else {
    emergencyButton = input.emergencyButton;
  }

  let measuredAt = "";
  if (input.measuredAt === undefined || input.measuredAt === null || input.measuredAt === "") {
    errors.push(issue("measuredAt", "MISSING", "measuredAt is required as an ISO 8601 string"));
  } else if (typeof input.measuredAt !== "string") {
    errors.push(issue("measuredAt", "INVALID_TYPE", "measuredAt must be an ISO 8601 string"));
  } else if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(input.measuredAt) ||
    !Number.isFinite(Date.parse(input.measuredAt))
  ) {
    errors.push(issue("measuredAt", "INVALID_VALUE", "measuredAt must be a valid ISO 8601 date-time"));
  } else {
    measuredAt = new Date(input.measuredAt).toISOString();
  }

  let sequenceNumber = 0;
  if (input.sequenceNumber === undefined || input.sequenceNumber === null) {
    errors.push(issue("sequenceNumber", "MISSING", "sequenceNumber is required"));
  } else if (
    typeof input.sequenceNumber !== "number" ||
    !Number.isSafeInteger(input.sequenceNumber) ||
    input.sequenceNumber < 0
  ) {
    errors.push(issue("sequenceNumber", "INVALID_VALUE", "sequenceNumber must be a non-negative safe integer"));
  } else {
    sequenceNumber = input.sequenceNumber as number;
  }

  if (errors.length > 0) return { success: false, errors, warnings };

  return {
    success: true,
    data: {
      deviceCode,
      userCode,
      latitude,
      longitude,
      speedKmh,
      batteryLevel,
      signalStrength,
      activityStatus,
      emergencyButton,
      measuredAt,
      sequenceNumber,
    },
    warnings,
  };
}
