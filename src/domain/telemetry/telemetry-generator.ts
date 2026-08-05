import type {
  ActivityStatus,
  TelemetryGenerationOptions,
  TelemetryPayload,
  TelemetryScenario,
} from "./telemetry-types";

const SCENARIO_COUNT: Record<TelemetryScenario, number> = {
  "normal-movement": 6,
  "long-stationary": 6,
  "danger-zone-entry": 6,
  "communication-loss": 5,
  "low-battery": 6,
};

const START = { latitude: 33.2456, longitude: 126.5632 };

export function generateTelemetryScenario(
  scenario: TelemetryScenario,
  options: TelemetryGenerationOptions = {},
): TelemetryPayload[] {
  const startAt = new Date(options.startAt ?? "2026-08-06T00:00:00.000Z");
  if (!Number.isFinite(startAt.getTime())) throw new Error("startAt must be a valid date-time");

  const intervalSeconds = options.intervalSeconds ?? 60;
  const startSequence = options.startSequence ?? 1;
  if (!Number.isSafeInteger(startSequence) || startSequence < 0) throw new Error("startSequence must be a non-negative integer");
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) throw new Error("intervalSeconds must be greater than zero");

  return Array.from({ length: SCENARIO_COUNT[scenario] }, (_, index) => {
    const communicationOffset = scenario === "communication-loss" && index >= 2 ? 3 : 0;
    const elapsedSteps = index + communicationOffset;
    const sequenceNumber = startSequence + elapsedSteps;
    const measuredAt = new Date(startAt.getTime() + elapsedSteps * intervalSeconds * 1_000).toISOString();
    const state = scenarioState(scenario, index);

    return {
      deviceCode: options.deviceCode ?? "TW-JEJU-0001",
      userCode: options.userCode ?? "USER-0001",
      latitude: Number((START.latitude + state.latitudeDelta).toFixed(6)),
      longitude: Number((START.longitude + state.longitudeDelta).toFixed(6)),
      speedKmh: state.speedKmh,
      batteryLevel: state.batteryLevel,
      signalStrength: state.signalStrength,
      activityStatus: state.activityStatus,
      emergencyButton: state.emergencyButton,
      measuredAt,
      sequenceNumber,
    };
  });
}

interface ScenarioState {
  latitudeDelta: number;
  longitudeDelta: number;
  speedKmh: number;
  batteryLevel: number;
  signalStrength: number;
  activityStatus: ActivityStatus;
  emergencyButton: boolean;
}

function scenarioState(scenario: TelemetryScenario, index: number): ScenarioState {
  const base: ScenarioState = {
    latitudeDelta: index * 0.00045,
    longitudeDelta: index * 0.00055,
    speedKmh: 4.2 + index * 0.3,
    batteryLevel: 86 - index,
    signalStrength: -72 - index,
    activityStatus: "MOVING",
    emergencyButton: false,
  };

  if (scenario === "long-stationary") {
    return { ...base, latitudeDelta: 0, longitudeDelta: 0, speedKmh: 0, activityStatus: "STATIONARY" };
  }
  if (scenario === "danger-zone-entry") {
    const entered = index >= 3;
    return { ...base, activityStatus: entered ? "DANGER_ZONE" : "MOVING", emergencyButton: index >= 4 };
  }
  if (scenario === "communication-loss") {
    return { ...base, signalStrength: index === 1 ? -119 : index >= 2 ? -103 + index : -91 };
  }
  if (scenario === "low-battery") {
    return { ...base, batteryLevel: Math.max(3, 18 - index * 3), speedKmh: 2.5 };
  }
  return base;
}
