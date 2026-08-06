"use client";

import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { useMonitoringSnapshot } from "@/hooks/use-monitoring-snapshot";
import { RepositoryState } from "@/components/repository-state";
import styles from "./secondary-page.module.css";

type Page = "monitoring" | "alerts" | "operations";
const dateTime = new Intl.DateTimeFormat("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

export function RepositorySecondaryPage({ page }: { page: Page }) {
  const snapshot = useMonitoringSnapshot();
  const [query, setQuery] = useState("");
  const users = useMemo(() => snapshot.data?.users ?? [], [snapshot.data?.users]);
  const alerts = useMemo(() => snapshot.data?.alerts ?? [], [snapshot.data?.alerts]);
  const devices = snapshot.data?.devices ?? [];
  const organizations = snapshot.data?.organizations ?? [];
  const normalized = query.trim().toLocaleLowerCase("ko-KR");
  const filteredUsers = useMemo(() => users.filter((user) => `${user.name} ${user.id} ${user.deviceId ?? ""} ${user.organizationName ?? ""}`.toLocaleLowerCase("ko-KR").includes(normalized)), [normalized, users]);
  const filteredAlerts = useMemo(() => alerts.filter((alert) => `${alert.title} ${alert.message} ${alert.id}`.toLocaleLowerCase("ko-KR").includes(normalized)), [alerts, normalized]);

  if (!snapshot.data && snapshot.status !== "ready") return <RepositoryState status={snapshot.status} error={snapshot.error} onRetry={snapshot.refresh} />;
  return <div className={styles.page}>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>{page === "monitoring" ? "해녀·장치·최신 위치" : page === "alerts" ? "위험 알림 목록" : "운영 대상 관리"}</h2><p>로그인 사용자의 조직 권한 범위</p></div><button type="button" className={styles.primaryButton} onClick={snapshot.refresh} disabled={snapshot.refreshing}><RefreshCw /> 새로고침</button></div>
      <div className={styles.filters}><label className={styles.search}><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="이름·ID 검색" /></label></div>
      <div className={styles.tableWrap}>
        {page === "monitoring" && <table><thead><tr><th>해녀 / 장치</th><th>조직·활동지역</th><th>최신 위치</th><th>활동·속도</th><th>상태·통신</th></tr></thead><tbody>{filteredUsers.map((user) => <tr key={user.id}><td><b>{user.name}</b><small>{user.id} · {user.deviceId ?? "미배정"}</small></td><td>{user.organizationName ?? "-"}<small>{user.location}</small></td><td>{user.latitude.toFixed(5)}, {user.longitude.toFixed(5)}</td><td>{user.activity}<small>{user.speed}</small></td><td>{user.statusLabel}<small>{user.lastCommunicatedAt ? dateTime.format(new Date(user.lastCommunicatedAt)) : "통신 기록 없음"}</small></td></tr>)}</tbody></table>}
        {page === "alerts" && <table><thead><tr><th>알림</th><th>등급</th><th>내용</th><th>상태</th><th>발생시각</th></tr></thead><tbody>{filteredAlerts.map((alert) => <tr key={alert.id}><td><b>{alert.title}</b><small>{alert.id}</small></td><td>{alert.severity}</td><td>{alert.message}</td><td>{alert.status}</td><td>{dateTime.format(new Date(alert.occurredAt))}</td></tr>)}</tbody></table>}
        {page === "operations" && <table><thead><tr><th>ID</th><th>이름</th><th>구분</th><th>소속·배정</th><th>상태</th><th>최근 통신</th></tr></thead><tbody>{organizations.filter((item) => `${item.name} ${item.id}`.toLocaleLowerCase("ko-KR").includes(normalized)).map((item) => <tr key={`org-${item.id}`}><td><b>{item.id}</b></td><td>{item.name}</td><td>조직</td><td>{item.region}</td><td>{item.type}</td><td>-</td></tr>)}{filteredUsers.map((user) => <tr key={`user-${user.id}`}><td><b>{user.id}</b></td><td>{user.name}</td><td>해녀</td><td>{user.organizationName ?? "-"}</td><td>{user.statusLabel}</td><td>{user.updatedAt}</td></tr>)}{devices.filter((item) => `${item.code} ${item.id}`.toLocaleLowerCase("ko-KR").includes(normalized)).map((item) => <tr key={`device-${item.id}`}><td><b>{item.code}</b></td><td>{item.type}</td><td>장치</td><td>{item.assignedUserId ?? "미배정"}</td><td>{item.status}</td><td>{item.lastCommunicatedAt ? dateTime.format(new Date(item.lastCommunicatedAt)) : "-"}</td></tr>)}</tbody></table>}
      </div>
    </section>
  </div>;
}
