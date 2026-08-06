"use client";

import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { useMonitoringSnapshot } from "@/hooks/use-monitoring-snapshot";
import { RepositoryState } from "@/components/repository-state";
import { getBrowserClient } from "@/lib/supabase/client";
import type { AlertSummary } from "@/lib/repositories/monitoring-repository";
import styles from "./secondary-page.module.css";

type Page = "monitoring" | "alerts" | "operations";
const dateTime = new Intl.DateTimeFormat("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

export function RepositorySecondaryPage({ page }: { page: Page }) {
  const snapshot = useMonitoringSnapshot();
  const [query, setQuery] = useState("");
  const [updatingAlert, setUpdatingAlert] = useState<string | null>(null);
  const users = useMemo(() => snapshot.data?.users ?? [], [snapshot.data?.users]);
  const alerts = useMemo(() => snapshot.data?.alerts ?? [], [snapshot.data?.alerts]);
  const devices = snapshot.data?.devices ?? [];
  const organizations = snapshot.data?.organizations ?? [];
  const normalized = query.trim().toLocaleLowerCase("ko-KR");
  const filteredUsers = useMemo(() => users.filter((user) => `${user.name} ${user.id} ${user.deviceId ?? ""} ${user.organizationName ?? ""}`.toLocaleLowerCase("ko-KR").includes(normalized)), [normalized, users]);
  const filteredAlerts = useMemo(() => alerts.filter((alert) => `${alert.title} ${alert.message} ${alert.id}`.toLocaleLowerCase("ko-KR").includes(normalized)), [alerts, normalized]);
  const unresolvedAlertCount = alerts.filter((alert) => alert.status !== "resolved").length;
  const advanceAlert = async (alert: AlertSummary) => {
    setUpdatingAlert(alert.id); const client = getBrowserClient(); const { data: auth } = await client.auth.getUser(); const now = new Date().toISOString();
    const update = alert.status === "open" ? { status: "acknowledged", acknowledged_at: now, assigned_profile_id: auth.user?.id ?? null }
      : alert.status === "acknowledged" ? { status: "responding", response_started_at: now }
      : alert.status === "responding" ? { status: "resolved", resolved_at: now } : null;
    if (update) await client.from("alerts").update(update).eq("id", alert.id);
    await snapshot.refresh(); setUpdatingAlert(null);
  };
  const statusLabel = (status: string) => ({ open: "플랫폼 알림 생성", acknowledged: "담당자 확인", responding: "대응 진행", resolved: "해결 완료" }[status] ?? status);

  if (!snapshot.data && snapshot.status !== "ready") return <RepositoryState status={snapshot.status} error={snapshot.error} onRetry={snapshot.refresh} />;
  return <div className={styles.page}>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>{page === "monitoring" ? "해녀·장치·최신 위치" : page === "alerts" ? "위험 알림 목록" : "운영 대상 관리"}</h2><p>{page === "alerts" ? `미해결 알림 ${unresolvedAlertCount}건 · 계정의 조직 권한 범위` : "로그인 사용자의 조직 권한 범위"}</p></div><button type="button" className={styles.primaryButton} onClick={snapshot.refresh} disabled={snapshot.refreshing}><RefreshCw /> 새로고침</button></div>
      <div className={styles.filters}><label className={styles.search}><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="이름·ID 검색" /></label></div>
      <div className={styles.tableWrap}>
        {page === "monitoring" && <table><thead><tr><th>해녀 / 장치</th><th>조직·활동지역</th><th>최신 위치</th><th>활동·속도</th><th>상태·통신</th></tr></thead><tbody>{filteredUsers.map((user) => <tr key={user.id}><td><b>{user.name}</b><small>{user.id} · {user.deviceId ?? "미배정"}</small></td><td>{user.organizationName ?? "-"}<small>{user.location}</small></td><td>{user.latitude.toFixed(5)}, {user.longitude.toFixed(5)}</td><td>{user.activity}<small>{user.speed}</small></td><td>{user.statusLabel}<small>{user.lastCommunicatedAt ? dateTime.format(new Date(user.lastCommunicatedAt)) : "통신 기록 없음"}</small></td></tr>)}</tbody></table>}
        {page === "alerts" && <table><thead><tr><th>알림</th><th>등급</th><th>내용</th><th>상태·담당자</th><th>발생시각</th><th>처리</th></tr></thead><tbody>{filteredAlerts.map((alert) => <tr key={alert.id}><td><b>{alert.title}</b><small>{alert.id}</small></td><td>{alert.severity}</td><td>{alert.message}<small>외부 알림 연동 예정 · 실제 문자/푸시 미전송</small></td><td>{statusLabel(alert.status)}<small>{alert.assignedProfileId ? `담당자 ${alert.assignedProfileId}` : "담당자 미지정"}</small></td><td>{dateTime.format(new Date(alert.occurredAt))}</td><td><button type="button" className={styles.primaryButton} disabled={alert.status === "resolved" || updatingAlert === alert.id} onClick={() => void advanceAlert(alert)}>{alert.status === "open" ? "확인" : alert.status === "acknowledged" ? "대응 시작" : alert.status === "responding" ? "해결" : "완료"}</button></td></tr>)}</tbody></table>}
        {page === "operations" && <table><thead><tr><th>ID</th><th>이름</th><th>구분</th><th>소속·배정</th><th>상태</th><th>최근 통신</th></tr></thead><tbody>{organizations.filter((item) => `${item.name} ${item.id}`.toLocaleLowerCase("ko-KR").includes(normalized)).map((item) => <tr key={`org-${item.id}`}><td><b>{item.id}</b></td><td>{item.name}</td><td>조직</td><td>{item.region}</td><td>{item.type}</td><td>-</td></tr>)}{filteredUsers.map((user) => <tr key={`user-${user.id}`}><td><b>{user.id}</b></td><td>{user.name}</td><td>해녀</td><td>{user.organizationName ?? "-"}</td><td>{user.statusLabel}</td><td>{user.updatedAt}</td></tr>)}{devices.filter((item) => `${item.code} ${item.id}`.toLocaleLowerCase("ko-KR").includes(normalized)).map((item) => <tr key={`device-${item.id}`}><td><b>{item.code}</b></td><td>{item.type}</td><td>장치</td><td>{item.assignedUserId ?? "미배정"}</td><td>{item.status}</td><td>{item.lastCommunicatedAt ? dateTime.format(new Date(item.lastCommunicatedAt)) : "-"}</td></tr>)}</tbody></table>}
      </div>
    </section>
  </div>;
}
