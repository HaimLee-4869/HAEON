"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";

import type { AuthUser, UserRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/client";
import { useRealtimeStatus } from "@/components/realtime-provider";
import { useMonitoringSnapshot } from "@/hooks/use-monitoring-snapshot";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "통합 관제 대시보드", subtitle: "실시간 해녀 안전 모니터링 시스템" },
  "/monitoring": { title: "위치 모니터링", subtitle: "해녀와 스마트 웨어러블의 위치·상태 현황" },
  "/risk": { title: "실시간 위험 분석", subtitle: "규칙 기반 해녀 위험점수 및 대응 현황" },
  "/alerts": { title: "위험 알림 관리", subtitle: "위험 알림 확인과 처리 상태 관리" },
  "/analytics": { title: "활동·위험 분석", subtitle: "활동 추이와 위험 발생 통계" },
  "/operations": { title: "운영 관리", subtitle: "해녀·해역과 스마트 웨어러블 통합 관리" },
  "/settings": { title: "시스템 설정", subtitle: "위험 기준과 알림·시스템 운영 설정" },
};

const roleLabels: Record<UserRole, string> = {
  super_admin: "최고 관리자",
  organization_admin: "기관 관리자",
  operator: "운영자",
  viewer: "조회자",
};

export function Topbar({ user }: Readonly<{ user: AuthUser }>) {
  const realtime = useRealtimeStatus();
  const monitoring = useMonitoringSnapshot();
  const pathname = usePathname();
  const router = useRouter();
  const meta = pageMeta[pathname] ?? pageMeta["/dashboard"];
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const connectionLabel = realtime.state === "live"
    ? realtime.lastReceivedAt ? "실시간 수신" : "채널 연결 · 이벤트 대기"
    : realtime.state === "reconnecting" || realtime.state === "connecting"
      ? "재연결 중"
      : realtime.state === "polling" ? "polling으로 동작 중" : "연결 실패";
  const lastReceivedLabel = realtime.lastReceivedAt
    ? `마지막 정상 수신 ${new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(realtime.lastReceivedAt))}`
    : "아직 수신된 이벤트 없음";
  const roleText = user.roles.length > 0
    ? user.roles.map((role) => roleLabels[role]).join(" · ")
    : "역할 미지정";
  const unresolvedAlerts = monitoring.data?.alerts.filter((alert) => alert.status !== "resolved").length ?? 0;
  const alertBadge = unresolvedAlerts > 99 ? "99+" : String(unresolvedAlerts);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <div className="mobile-brand" aria-hidden="true"><ShieldCheck /></div>
      <div className="page-title"><h1>{meta.title}</h1><p>{meta.subtitle}</p></div>
      <div className="top-actions">
        <div className={`connection-status ${realtime.state}`} title={lastReceivedLabel} role="status"><RefreshCw className={realtime.state === "connecting" || realtime.state === "reconnecting" ? "spin" : undefined} aria-hidden="true" /><i className="status-dot" aria-hidden="true" /><span>{connectionLabel}</span></div>
        <Link className="notification-button" href="/alerts" aria-label={`알림 관리, 미해결 알림 ${unresolvedAlerts}건`} title="알림 관리"><Bell aria-hidden="true" />{unresolvedAlerts > 0 && <span className="notification-badge">{alertBadge}</span>}</Link>
        <div className="profile-menu">
          <button className="profile-button" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
            <span className="avatar" aria-hidden="true"><UserRound /></span>
            <span className="profile-summary"><strong>{user.displayName}</strong><small>{roleText}</small></span>
            <ChevronDown className="profile-chevron" aria-hidden="true" />
          </button>
          {profileOpen && (
            <div className="profile-popover">
              <strong>{user.displayName}</strong><span>{user.email}</span><span>{roleText}</span>
              {user.hasProfileError && <p role="alert">프로필 정보를 모두 불러오지 못했습니다.</p>}
              <button type="button" onClick={handleSignOut} disabled={signingOut}>{signingOut ? "로그아웃 중…" : "로그아웃"}</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
