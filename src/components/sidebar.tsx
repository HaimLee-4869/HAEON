"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

const navigation = [
  { label: "실시간 관제", icon: LayoutDashboard, href: "/dashboard" },
  { label: "위치 모니터링", icon: MapPin },
  { label: "AI 위험 예측", icon: Radar, href: "/risk" },
  { label: "알림 관리", icon: Bell },
  { label: "데이터 분석", icon: ChartNoAxesCombined },
  { label: "운영 관리", icon: SlidersHorizontal },
  { label: "시스템 설정", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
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
        {navigation.map(({ label, icon: Icon, href }) => {
          const content = <><span className="nav-icon" aria-hidden="true"><Icon /></span><span>{label}</span></>;
          if (href) {
            const active = pathname === href;
            return <Link className={active ? "active" : undefined} href={href} aria-current={active ? "page" : undefined} key={label}>{content}</Link>;
          }
          return <button className="disabled" type="button" disabled title="준비 중" key={label}>{content}</button>;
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
