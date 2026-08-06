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
  { label: "통합 대시보드", icon: LayoutDashboard, href: "/dashboard" },
  { label: "위치 모니터링", icon: MapPin, href: "/monitoring" },
  { label: "실시간 위험 분석", icon: Radar, href: "/risk" },
  { label: "알림 관리", icon: Bell, href: "/alerts" },
  { label: "데이터 분석", icon: ChartNoAxesCombined, href: "/analytics" },
  { label: "운영 관리", icon: SlidersHorizontal, href: "/operations" },
  { label: "시스템 설정", icon: Settings, href: "/settings" },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link className="brand" href="/dashboard" aria-label="HAEON SAFE 통합 관제 대시보드로 이동">
        <span className="brand-mark" aria-hidden="true"><ShieldCheck /></span>
        <span>HAEON SAFE</span>
      </Link>

      <div className="nav-label">관리자 메뉴</div>
      <nav className="navigation" aria-label="주요 메뉴">
        {navigation.map(({ label, icon: Icon, href }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link className={active ? "active" : undefined} href={href} aria-current={active ? "page" : undefined} key={href}>
              <span className="nav-icon" aria-hidden="true"><Icon /></span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <section className="linked-organizations" aria-label="연계 기관">
        <h2>연계 기관</h2>
        <div className="organization-list">
          {["해양수산부", "지자체·어촌계", "해양경찰청", "가족·보호자"].map((organization) => (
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
