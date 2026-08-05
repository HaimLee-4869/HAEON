export type MonitoringStatus = "safe" | "caution" | "warning" | "danger" | "offline";
export type UserType = "해녀" | "어업인";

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
};
