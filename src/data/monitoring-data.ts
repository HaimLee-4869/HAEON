import type { MonitoringUser } from "@/types/monitoring";

export const monitoringUsers: Array<Omit<MonitoringUser, "dataSource">> = [
  { id: "AMA-0112", name: "AMA-0112", type: "해녀", status: "safe", statusLabel: "안전", location: "제주 제주시 애월읍", latitude: 33.4621, longitude: 126.3112, position: { left: 26, top: 33 }, activity: "조업 활동 중", speed: "0.8 km/h", updatedAt: "방금 전" },
  { id: "AMA-0244", name: "AMA-0244", type: "어업인", status: "safe", statusLabel: "안전", location: "제주 서귀포시 대정읍", latitude: 33.2384, longitude: 126.2531, position: { left: 20, top: 57 }, activity: "연안 이동 중", speed: "2.4 km/h", updatedAt: "2분 전" },
  { id: "AMA-0181", name: "AMA-0181", type: "해녀", status: "caution", statusLabel: "주의", location: "제주 서귀포시 남원읍", latitude: 33.2718, longitude: 126.7012, position: { left: 65, top: 60 }, activity: "잠수 활동 중", speed: "0.4 km/h", updatedAt: "1분 전" },
  { id: "AMA-0302", name: "AMA-0302", type: "어업인", status: "warning", statusLabel: "경고", location: "제주 제주시 구좌읍", latitude: 33.5282, longitude: 126.8314, position: { left: 74, top: 30 }, activity: "높은 파고 구간 이동", speed: "3.1 km/h", updatedAt: "3분 전" },
  { id: "AMA-0414", name: "AMA-0414", type: "어업인", status: "offline", statusLabel: "통신 없음", location: "제주 서귀포시 성산읍", latitude: 33.4026, longitude: 126.9224, position: { left: 79, top: 47 }, activity: "위치 확인 불가", speed: "-", updatedAt: "18분 전" },
  { id: "AMA-0321", name: "AMA-0321", type: "해녀", status: "danger", statusLabel: "위험", location: "제주 서귀포시 표선면", latitude: 33.3267, longitude: 126.8328, position: { left: 35, top: 44 }, activity: "해업 활동 중", speed: "1.2 km/h", updatedAt: "1분 전" },
];

export const MIN_ZOOM_LEVEL = 1;
export const MAX_ZOOM_LEVEL = 3;
export const DEFAULT_ZOOM_LEVEL = 1;
