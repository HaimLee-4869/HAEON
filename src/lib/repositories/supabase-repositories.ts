import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

import type { RiskInput } from "@/domain/risk/risk-types";
import { getRiskLevel } from "@/domain/risk/risk-rules";
import type {
  MonitoringRepository,
  MonitoringSnapshot,
  RiskRepository,
  RiskSnapshot,
} from "@/lib/repositories/monitoring-repository";
import { RepositoryError, toRepositoryError } from "@/lib/repositories/repository-errors";
import type { Database, Json, Tables } from "@/types/supabase";
import type { MonitoringStatus, MonitoringUser, UserType } from "@/types/monitoring";
import type {
  MarineEnvironment,
  RiskAlert,
  RiskIconName,
  RiskLevel,
  RiskMarker,
  RiskRegion,
  RiskTone,
} from "@/types/risk";

type OrganizationRow = Tables<"organizations">;
type HaenyeoRow = Tables<"haenyeo">;
type DeviceRow = Tables<"devices">;
type DeviceLocationRow = Tables<"device_locations">;
type WorkSessionRow = Tables<"work_sessions">;
type RiskScoreRow = Tables<"risk_scores">;
type AlertRow = Tables<"alerts">;

type RepositoryData = {
  organizations: readonly OrganizationRow[];
  haenyeo: readonly HaenyeoRow[];
  devices: readonly DeviceRow[];
  locations: readonly DeviceLocationRow[];
  sessions: readonly WorkSessionRow[];
  riskScores: readonly RiskScoreRow[];
  alerts: readonly AlertRow[];
};

export interface RepositoryDataGateway {
  load(): Promise<RepositoryData>;
}

type QueryResult<T> = { data: T | null; error: PostgrestError | null };

function unwrap<T>(result: QueryResult<T>, resource: string): T {
  if (result.error) throw toRepositoryError(result.error, resource);
  if (result.data === null) {
    throw new RepositoryError("INVALID_DATA", `${resource} 응답에 데이터가 없습니다.`);
  }
  return result.data;
}

export class SupabaseRepositoryDataGateway implements RepositoryDataGateway {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async load(): Promise<RepositoryData> {
    const [organizationsResult, haenyeoResult, devicesResult, sessionsResult, alertsResult] =
      await Promise.all([
        this.client.from("organizations").select("*").order("name"),
        this.client.from("haenyeo").select("*").order("user_code"),
        this.client.from("devices").select("*").order("device_code"),
        this.client.from("work_sessions").select("*").order("started_at", { ascending: false }),
        this.client.from("alerts").select("*").order("occurred_at", { ascending: false }),
      ]);

    const organizations = unwrap(organizationsResult, "조직");
    if (organizations.length === 0) await this.assertOrganizationAccess();

    const haenyeo = unwrap(haenyeoResult, "사용자");
    const devices = unwrap(devicesResult, "장치");
    const deviceIds = devices.map(({ id }) => id);
    const haenyeoIds = haenyeo.map(({ id }) => id);

    const [locations, riskScores] = await Promise.all([
      this.loadLatestLocations(deviceIds),
      this.loadLatestRiskScores(haenyeoIds),
    ]);

    return {
      organizations,
      haenyeo,
      devices,
      locations,
      sessions: unwrap(sessionsResult, "작업 세션"),
      riskScores,
      alerts: unwrap(alertsResult, "알림"),
    };
  }

  private async assertOrganizationAccess(): Promise<void> {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) {
      throw new RepositoryError("UNAUTHENTICATED", "로그인 후 모니터링 데이터에 접근할 수 있습니다.", {
        cause: error ?? undefined,
      });
    }
    throw new RepositoryError(
      "ACCESS_DENIED",
      "접근 가능한 조직이 없습니다. 조직 소속과 RLS 권한을 확인해 주세요.",
    );
  }

  private async loadLatestLocations(deviceIds: readonly string[]): Promise<DeviceLocationRow[]> {
    const results = await Promise.all(
      deviceIds.map((deviceId) =>
        this.client
          .from("device_locations")
          .select("*")
          .eq("device_id", deviceId)
          .order("sequence_number", { ascending: false, nullsFirst: false })
          .order("measured_at", { ascending: false })
          .limit(1),
      ),
    );
    return results.flatMap((result) => unwrap(result, "최신 위치"));
  }

  private async loadLatestRiskScores(haenyeoIds: readonly string[]): Promise<RiskScoreRow[]> {
    const results = await Promise.all(
      haenyeoIds.map((haenyeoId) =>
        this.client
          .from("risk_scores")
          .select("*")
          .eq("haenyeo_id", haenyeoId)
          .order("calculated_at", { ascending: false })
          .limit(1),
      ),
    );
    return results.flatMap((result) => unwrap(result, "최신 위험점수"));
  }
}

const environment: MarineEnvironment = {
  weather: "정보 없음",
  waveHeight: "-",
  waterTemperature: "-",
  current: "-",
  windSpeed: "-",
};

const statusLabels: Record<MonitoringStatus, string> = {
  safe: "안전", caution: "주의", warning: "경고", danger: "위험", offline: "통신 없음",
};
const riskLabels: Record<string, RiskLevel> = {
  safe: "안전", caution: "주의", warning: "경고", danger: "위험",
};

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })
    .format(new Date(value));
}

function position(latitude: number, longitude: number): { left: number; top: number } {
  const left = Math.max(3, Math.min(97, ((longitude - 126.05) / 1.0) * 100));
  const top = Math.max(3, Math.min(97, ((33.65 - latitude) / 0.6) * 100));
  return { left, top };
}

function region(value: string): RiskRegion {
  if (/동|east/i.test(value)) return "제주 동부";
  if (/남|south/i.test(value)) return "제주 남부";
  if (/서|west/i.test(value)) return "제주 서부";
  return "제주 북부";
}

function status(device: DeviceRow | undefined, score: RiskScoreRow | undefined): MonitoringStatus {
  if (!device || device.status !== "online") return "offline";
  return score ? getRiskLevel(score.score) : "safe";
}

function objectFactor(value: Json): Record<string, Json | undefined> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}

function numberFactor(factors: Record<string, Json | undefined>, key: string): number | null {
  return typeof factors[key] === "number" ? factors[key] : null;
}

function stringFactor(factors: Record<string, Json | undefined>, key: string): string | null {
  return typeof factors[key] === "string" ? factors[key] : null;
}

function sessionStatus(value: string | undefined): RiskInput["workSessionStatus"] {
  return value === "scheduled" || value === "active" || value === "completed" || value === "cancelled"
    ? value
    : null;
}

function booleanFactor(factors: Record<string, Json | undefined>, key: string): boolean | null {
  return typeof factors[key] === "boolean" ? factors[key] : null;
}

function toMonitoringUsers(data: RepositoryData): MonitoringUser[] {
  return data.haenyeo.flatMap((person) => {
    const device = data.devices.find(({ assigned_haenyeo_id }) => assigned_haenyeo_id === person.id);
    const location = device && data.locations.find(({ device_id }) => device_id === device.id);
    if (!location) return [];
    const score = data.riskScores.find(({ haenyeo_id }) => haenyeo_id === person.id);
    const currentStatus = status(device, score);
    return [{
      id: person.user_code,
      name: person.display_name,
      type: (person.user_type === "haenyeo" ? "해녀" : "어업인") as UserType,
      status: currentStatus,
      statusLabel: statusLabels[currentStatus],
      location: person.activity_region,
      latitude: location.latitude,
      longitude: location.longitude,
      position: position(location.latitude, location.longitude),
      activity: location.activity_status,
      speed: location.speed_kmh === null ? "-" : `${location.speed_kmh.toFixed(1)} km/h`,
      updatedAt: formatTime(location.measured_at),
      deviceId: device.device_code,
      deviceStatus: device.status,
      batteryLevel: device.battery_level,
      lastCommunicatedAt: device.last_communicated_at,
      riskScore: score?.score ?? null,
      organizationName: data.organizations.find(({ id }) => id === person.organization_id)?.name,
      sequenceNumber: location.sequence_number,
      dataSource: location.sequence_number !== null || location.raw_payload !== null
        ? "simulation_telemetry"
        : "seed",
    }];
  });
}

function toRiskMarkers(data: RepositoryData): RiskMarker[] {
  return data.riskScores.flatMap((score) => {
    const person = data.haenyeo.find(({ id }) => id === score.haenyeo_id);
    const location = data.locations.find(({ haenyeo_id }) => haenyeo_id === score.haenyeo_id);
    if (!person || !location) return [];
    const markerStatus = getRiskLevel(score.score);
    return [{
      id: score.id,
      target: person.user_type === "haenyeo" ? "해녀" : "이용자",
      region: region(person.activity_region),
      level: riskLabels[markerStatus],
      status: markerStatus,
      position: position(location.latitude, location.longitude),
      latitude: location.latitude,
      longitude: location.longitude,
      score: score.score,
      calculatedAt: score.calculated_at,
      warning: markerStatus === "warning" || markerStatus === "danger" || undefined,
    }];
  });
}

function alertPresentation(severity: string): { tone: RiskTone; icon: RiskIconName } {
  if (severity === "danger") return { tone: "red", icon: "alert" };
  if (severity === "warning" || severity === "caution") return { tone: "orange", icon: "weather" };
  return { tone: "blue", icon: "update" };
}

function toRiskAlerts(data: RepositoryData): RiskAlert[] {
  return data.alerts.filter((alert) => alert.status === "open").map((alert) => {
    const location = data.locations.find(({ haenyeo_id }) => haenyeo_id === alert.haenyeo_id);
    const device = data.devices.find(({ id }) => id === alert.device_id);
    const session = data.sessions.find(({ haenyeo_id, status, ended_at }) =>
      haenyeo_id === alert.haenyeo_id && status === "active" && ended_at === null,
    );
    const score = data.riskScores.find(({ haenyeo_id }) => haenyeo_id === alert.haenyeo_id);
    const factors = objectFactor(score?.factors ?? {});
    const riskInput: RiskInput = {
      assessedAt: score?.calculated_at ?? alert.occurred_at,
      position: location ? { latitude: location.latitude, longitude: location.longitude } : null,
      activityStatus: location?.activity_status ?? null,
      lastMovementAt: location?.measured_at ?? null,
      workStartedAt: session?.started_at ?? null,
      plannedWorkEndAt: stringFactor(factors, "plannedWorkEndAt"),
      workEndedAt: session?.ended_at ?? null,
      workSessionStatus: sessionStatus(session?.status),
      windSpeedMps: numberFactor(factors, "windSpeedMps"),
      waveHeightM: numberFactor(factors, "waveHeightM"),
      waterTemperatureC: numberFactor(factors, "waterTemperatureC"),
      communicationStatus: device?.status === "online" || device?.status === "offline" || device?.status === "maintenance" ? device.status : "unknown",
      hasAssignedDevice: device?.assigned_haenyeo_id === alert.haenyeo_id,
      lastCommunicationAt: device?.last_communicated_at ?? null,
      isInDangerZone: booleanFactor(factors, "isInDangerZone"),
      weatherAlert: (() => {
        const value = stringFactor(factors, "weatherAlert");
        return value === "none" || value === "wave_advisory" || value === "wave_warning" ? value : null;
      })(),
    };
    return {
      id: alert.id,
      title: alert.title,
      time: formatTime(alert.occurred_at),
      lines: [alert.message],
      ...alertPresentation(alert.severity),
      markerId: score?.id,
      riskInput,
      environment,
    };
  });
}

export class SupabaseMonitoringRepository implements MonitoringRepository {
  constructor(private readonly gateway: RepositoryDataGateway) {}
  async getMonitoringSnapshot(): Promise<MonitoringSnapshot> {
    const data = await this.gateway.load();
    return {
      users: toMonitoringUsers(data),
      organizations: data.organizations.map(({ id, name, region, type }) => ({ id, name, region, type })),
      devices: data.devices.map((device) => ({ id: device.id, code: device.device_code, type: device.device_type, status: device.status, batteryLevel: device.battery_level, assignedUserId: device.assigned_haenyeo_id, lastCommunicatedAt: device.last_communicated_at })),
      alerts: data.alerts.map((alert) => ({ id: alert.id, title: alert.title, message: alert.message, severity: alert.severity, status: alert.status, occurredAt: alert.occurred_at, acknowledgedAt: alert.acknowledged_at, responseStartedAt: alert.response_started_at, resolvedAt: alert.resolved_at, assignedProfileId: alert.assigned_profile_id, userId: alert.haenyeo_id, deviceId: alert.device_id })),
    };
  }
}

export class SupabaseRiskRepository implements RiskRepository {
  constructor(private readonly gateway: RepositoryDataGateway) {}
  async getRiskSnapshot(): Promise<RiskSnapshot> {
    const data = await this.gateway.load();
    const latest = data.riskScores.reduce<string | null>(
      (current, row) => !current || row.calculated_at > current ? row.calculated_at : current,
      null,
    );
    return {
      alerts: toRiskAlerts(data),
      markers: toRiskMarkers(data),
      environment,
      updatedAtLabel: latest ? `업데이트 ${formatTime(latest)}` : "업데이트 정보 없음",
    };
  }
}
