export type Tone = "safe" | "caution" | "warning" | "danger" | "offline" | "brand";

export type MonitoringRow = { id: string; diver: string; village: string; device: string; location: string; status: string; tone: Tone; updated: string };
export const monitoringRows: MonitoringRow[] = [
  { id: "H-018", diver: "고미자", village: "성산 어촌계", device: "TW-0182", location: "성산포 동쪽 0.8km", status: "활동 중", tone: "safe", updated: "방금 전" },
  { id: "H-032", diver: "김영숙", village: "하도 어촌계", device: "TW-0321", location: "하도리 북동쪽 1.2km", status: "위험", tone: "danger", updated: "1분 전" },
  { id: "H-041", diver: "박순자", village: "월정 어촌계", device: "TW-0414", location: "월정리 동쪽 0.5km", status: "주의", tone: "caution", updated: "2분 전" },
  { id: "H-057", diver: "이정희", village: "구좌 어촌계", device: "TW-0577", location: "구좌읍 해안", status: "대기", tone: "brand", updated: "3분 전" },
  { id: "H-064", diver: "강춘화", village: "표선 어촌계", device: "TW-0643", location: "표선리 남쪽 0.9km", status: "연결 끊김", tone: "offline", updated: "18분 전" },
];

export type AlertRow = { id: string; occurred: string; level: string; tone: Tone; type: string; target: string; location: string; status: "미처리" | "처리 중" | "완료"; manager: string };
export const alertRows: AlertRow[] = [
  { id: "ALT-2408", occurred: "오늘 10:25", level: "긴급", tone: "danger", type: "위험구역 진입", target: "김영숙 · TW-0321", location: "하도리 북동쪽", status: "처리 중", manager: "오현수" },
  { id: "ALT-2407", occurred: "오늘 10:18", level: "경고", tone: "warning", type: "높은 파고", target: "성산 어촌계 8명", location: "성산포 동쪽", status: "미처리", manager: "-" },
  { id: "ALT-2406", occurred: "오늘 09:54", level: "주의", tone: "caution", type: "장시간 무활동", target: "박순자 · TW-0414", location: "월정리 동쪽", status: "완료", manager: "김서연" },
  { id: "ALT-2405", occurred: "오늘 09:22", level: "경고", tone: "warning", type: "장치 연결 끊김", target: "강춘화 · TW-0643", location: "표선리 남쪽", status: "처리 중", manager: "이도윤" },
  { id: "ALT-2404", occurred: "어제 17:42", level: "주의", tone: "caution", type: "수온 급변", target: "구좌 어촌계 5명", location: "구좌읍 해안", status: "완료", manager: "김서연" },
];

export const activityTrend = [
  { day: "월", activity: 76, risk: 18 }, { day: "화", activity: 84, risk: 24 }, { day: "수", activity: 68, risk: 32 },
  { day: "목", activity: 91, risk: 27 }, { day: "금", activity: 88, risk: 41 }, { day: "토", activity: 72, risk: 29 }, { day: "일", activity: 63, risk: 15 },
];
export const riskTypes = [
  { label: "기상 악화", value: 38, count: 18, tone: "danger" as Tone },
  { label: "위험구역 진입", value: 27, count: 13, tone: "warning" as Tone },
  { label: "장시간 무활동", value: 21, count: 10, tone: "caution" as Tone },
  { label: "장치 이상", value: 14, count: 7, tone: "brand" as Tone },
];

export type OperationRow = { id: string; name: string; kind: "해녀" | "어촌계" | "스마트 태왁"; group: string; contact: string; status: string; tone: Tone; lastActive: string };
export const operationRows: OperationRow[] = [
  { id: "H-018", name: "고미자", kind: "해녀", group: "성산 어촌계", contact: "010-****-1824", status: "정상", tone: "safe", lastActive: "방금 전" },
  { id: "H-032", name: "김영숙", kind: "해녀", group: "하도 어촌계", contact: "010-****-3211", status: "활동 중", tone: "brand", lastActive: "1분 전" },
  { id: "V-007", name: "월정 어촌계", kind: "어촌계", group: "제주시 구좌읍", contact: "064-***-0410", status: "정상", tone: "safe", lastActive: "오늘 09:10" },
  { id: "TW-0414", name: "스마트 태왁 0414", kind: "스마트 태왁", group: "박순자 배정", contact: "배터리 78%", status: "점검 필요", tone: "caution", lastActive: "2분 전" },
  { id: "TW-0643", name: "스마트 태왁 0643", kind: "스마트 태왁", group: "강춘화 배정", contact: "배터리 42%", status: "오프라인", tone: "offline", lastActive: "18분 전" },
];
