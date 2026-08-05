"use client";

import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export function Topbar() {
  const pathname = usePathname();
  const isRiskView = pathname === "/risk";
  const title = isRiskView ? "AI 위험 예측" : "통합 관제 대시보드";
  const subtitle = isRiskView ? "실시간 해양 위험 분석 및 대응 현황" : "실시간 해양 안전 모니터링 시스템";
  return (
    <header className="topbar">
      <div className="mobile-brand" aria-hidden="true">
        <ShieldCheck />
      </div>

      <div className="page-title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="top-actions">
        <div className="connection-status">
          <RefreshCw aria-hidden="true" />
          <i className="status-dot" aria-hidden="true" />
          <span>실시간 연결</span>
        </div>

        <button className="notification-button" type="button" aria-label="알림 3건">
          <Bell aria-hidden="true" />
          <span className="notification-badge">3</span>
        </button>

        <button className="profile-button" type="button">
          <span className="avatar" aria-hidden="true">
            <UserRound />
          </span>
          <span>관제 관리자</span>
          <ChevronDown className="profile-chevron" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
