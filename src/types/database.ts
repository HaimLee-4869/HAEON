export type UUID = string;
export type IsoTimestamp = string;

export type OrganizationType = "fishery_cooperative" | "local_government" | "public_agency" | "company";
export type HaenyeoUserType = "haenyeo" | "fisher";
export type HaenyeoStatus = "active" | "inactive";
export type DeviceNetworkType = "lora" | "lte" | "simulator";
export type DeviceStatus = "online" | "offline" | "maintenance";
export type RiskLevelCode = "safe" | "caution" | "warning" | "danger";
export type AlertSeverity = "info" | "caution" | "warning" | "danger";
export type AlertStatus = "open" | "acknowledged" | "resolved";
export type WorkSessionStatus = "scheduled" | "active" | "completed" | "cancelled";

export type GeographyPoint = {
  type: "Point";
  coordinates: [longitude: number, latitude: number];
};

export type OrganizationRow = {
  id: UUID;
  name: string;
  type: OrganizationType;
  region: string;
  created_at: IsoTimestamp;
  updated_at: IsoTimestamp;
};

export type HaenyeoRow = {
  id: UUID;
  organization_id: UUID;
  user_code: string;
  display_name: string;
  user_type: HaenyeoUserType;
  status: HaenyeoStatus;
  activity_region: string;
  emergency_contact: string | null;
  created_at: IsoTimestamp;
  updated_at: IsoTimestamp;
};

export type DeviceRow = {
  id: UUID;
  device_code: string;
  device_type: string;
  network_type: DeviceNetworkType;
  status: DeviceStatus;
  battery_level: number | null;
  assigned_haenyeo_id: UUID | null;
  last_communicated_at: IsoTimestamp | null;
  created_at: IsoTimestamp;
  updated_at: IsoTimestamp;
};

export type DeviceLocationRow = {
  id: UUID;
  device_id: UUID;
  haenyeo_id: UUID;
  latitude: number;
  longitude: number;
  location: GeographyPoint;
  speed_kmh: number | null;
  activity_status: string;
  measured_at: IsoTimestamp;
  created_at: IsoTimestamp;
};

export type WorkSessionRow = {
  id: UUID;
  haenyeo_id: UUID;
  device_id: UUID;
  started_at: IsoTimestamp;
  ended_at: IsoTimestamp | null;
  departure_location: GeographyPoint | null;
  returned_safely: boolean | null;
  status: WorkSessionStatus;
  created_at: IsoTimestamp;
  updated_at: IsoTimestamp;
};

export type RiskScoreRow = {
  id: UUID;
  haenyeo_id: UUID;
  device_id: UUID;
  score: number;
  level: RiskLevelCode;
  factors: Record<string, unknown>;
  calculated_at: IsoTimestamp;
  created_at: IsoTimestamp;
};

export type AlertRow = {
  id: UUID;
  haenyeo_id: UUID | null;
  device_id: UUID | null;
  type: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  location: GeographyPoint | null;
  status: AlertStatus;
  occurred_at: IsoTimestamp;
  acknowledged_at: IsoTimestamp | null;
  resolved_at: IsoTimestamp | null;
  created_at: IsoTimestamp;
  updated_at: IsoTimestamp;
};
