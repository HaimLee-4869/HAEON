export type MonitoringStatus = "safe" | "caution" | "warning" | "danger" | "offline";
export type UserType = "해녀" | "어업인";
export type MonitoringDataSource = "simulation_telemetry" | "seed" | "mock" | "field_device";

export type MapPosition = {
  left: number;
  top: number;
};

export type MonitoringUser = {
  id: string;
  name: string;
  type: UserType;
  status: MonitoringStatus;
  statusLabel: string;
  location: string;
  latitude: number;
  longitude: number;
  position: MapPosition;
  activity: string;
  speed: string;
  updatedAt: string;
  deviceId?: string;
  deviceStatus?: string;
  batteryLevel?: number | null;
  lastCommunicatedAt?: string | null;
  riskScore?: number | null;
  organizationName?: string;
  sequenceNumber?: number | null;
  dataSource: MonitoringDataSource;
};
