"use client";

import { usePathname } from "next/navigation";
import { Bell, ChevronDown, RefreshCw, ShieldCheck, UserRound } from "lucide-react";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "통합 관제 대시보드", subtitle: "실시간 해양 안전 모니터링 시스템" },
  "/monitoring": { title: "위치 모니터링", subtitle: "해녀와 스마트 태왁의 위치·상태 현황" },
  "/risk": { title: "AI 위험 예측", subtitle: "실시간 해양 위험 분석 및 대응 현황" },
  "/alerts": { title: "위험 알림 관리", subtitle: "위험 알림 확인과 처리 상태 관리" },
  "/analytics": { title: "활동·위험 분석", subtitle: "활동 추이와 위험 발생 통계" },
  "/operations": { title: "운영 관리", subtitle: "해녀·어촌계·스마트 태왁 통합 관리" },
  "/settings": { title: "시스템 설정", subtitle: "위험 기준과 알림·시스템 운영 설정" },
};

export function Topbar() {
  const pathname = usePathname();
  const meta = pageMeta[pathname] ?? pageMeta["/dashboard"];

  return (
    <header className="topbar">
      <div className="mobile-brand" aria-hidden="true"><ShieldCheck /></div>
      <div className="page-title"><h1>{meta.title}</h1><p>{meta.subtitle}</p></div>
      <div className="top-actions">
        <div className="connection-status"><RefreshCw aria-hidden="true" /><i className="status-dot" aria-hidden="true" /><span>실시간 연결</span></div>
        <button className="notification-button" type="button" aria-label="미확인 알림 3건"><Bell aria-hidden="true" /><span className="notification-badge">3</span></button>
        <button className="profile-button" type="button"><span className="avatar" aria-hidden="true"><UserRound /></span><span>관제 관리자</span><ChevronDown className="profile-chevron" aria-hidden="true" /></button>
      </div>
    </header>
  );
}
