import {
  Bell,
  ChartNoAxesCombined,
  LayoutDashboard,
  MapPin,
  Radar,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { DashboardView } from "@/components/app-shell";

const navigation = [
  { label: "실시간 관제", icon: LayoutDashboard, view: "monitoring" as const },
  { label: "위치 모니터링", icon: MapPin },
  { label: "AI 위험 예측", icon: Radar, view: "risk" as const },
  { label: "알림 관리", icon: Bell },
  { label: "데이터 분석", icon: ChartNoAxesCombined },
  { label: "운영 관리", icon: SlidersHorizontal },
  { label: "시스템 설정", icon: Settings },
];

type SidebarProps = {
  activeView: DashboardView;
  onViewChange: (view: DashboardView) => void;
};

export function Sidebar({ activeView, onViewChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <ShieldCheck />
        </span>
        <span>HAEON SAFE</span>
      </div>

      <div className="nav-label">관제 메뉴</div>
      <nav className="navigation" aria-label="주요 메뉴">
        {navigation.map(({ label, icon: Icon, view }) => {
          const active = view === activeView;
          return (
          <button
            className={active ? "active" : undefined}
            type="button"
            key={label}
            aria-current={active ? "page" : undefined}
            onClick={view ? () => onViewChange(view) : undefined}
          >
            <span className="nav-icon" aria-hidden="true">
              <Icon />
            </span>
            <span>{label}</span>
          </button>
          );
        })}
      </nav>

      <section className="linked-organizations" aria-label="연계 기관">
        <h2>연계 기관</h2>
        <div className="organization-list">
          {[
            "해양수산부",
            "지자체·어촌계",
            "해양경찰청",
            "가족·보호자",
          ].map((organization) => (
            <div className="organization-item" key={organization}>
              <i className="status-dot" aria-hidden="true" />
              {organization}
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
