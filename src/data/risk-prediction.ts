import {
  Bell,
  CircleAlert,
  CloudRainWind,
  RefreshCw,
  UserRoundCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type RiskAlert = {
  title: string;
  time: string;
  lines: string[];
  level: string;
  tone: "red" | "orange" | "blue";
  selected?: boolean;
  icon: LucideIcon;
};

export const riskAlerts: RiskAlert[] = [
  { title: "위험구역 접근 경고", time: "10:25", lines: ["사용자 : AMA-0321 (해녀)", "위치 : 제주 서귀포시 표선면 해안가"], level: "위험도 : 높음", tone: "red", selected: true, icon: CircleAlert },
  { title: "기상 악화 경고", time: "10:18", lines: ["지역 : 제주 남부 연안", "내용 : 풍랑주의보, 파도 높음"], level: "위험도 : 중간", tone: "orange", icon: CloudRainWind },
  { title: "장시간 활동 없음", time: "10:10", lines: ["사용자 : AMA-0178 (어업인)", "마지막 활동 : 30분 전"], level: "위험도 : 높음", tone: "red", icon: Bell },
  { title: "안전지역 이동 완료", time: "09:58", lines: ["사용자 : AMA-0456 (어업인)", "위치 : 제주 제주시 구좌읍"], level: "상태 : 안전", tone: "blue", icon: UserRoundCheck },
  { title: "AI 위험 예측 업데이트", time: "09:45", lines: ["내용 : 오후 시간대 위험도 상승 예상", "대상 지역 : 제주 동부 연안"], level: "위험도 : 높음", tone: "blue", icon: RefreshCw },
];

export const riskMarkers = [
  { tone: "safe", left: "28%", top: "27%" },
  { tone: "caution", left: "67%", top: "29%" },
  { tone: "safe", left: "74%", top: "45%" },
  { tone: "danger", left: "79%", top: "59%", warning: true },
  { tone: "danger", left: "68%", top: "76%", warning: true },
  { tone: "caution", left: "31%", top: "76%" },
  { tone: "safe", left: "22%", top: "57%" },
] as const;

export const filterOptions = ["전체", "이용자", "어선", "해녀"] as const;

export const connectionRows = [
  { label: "전체 연결 장치", value: "128대", tone: "" },
  { label: "온라인 장치", value: "116대 (90.6%)", tone: "safe" },
  { label: "통신 없음", value: "12대 (9.4%)", tone: "offline" },
] as const;

export const riskUpdateTime = "업데이트 10:30 AM";
