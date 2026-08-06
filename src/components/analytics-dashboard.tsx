"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BatteryCharging, BellRing, Clock3, MapPinned, Radio, ShieldAlert, UsersRound, Waves } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/supabase";
import styles from "./secondary-page.module.css";

type Period = 1 | 7 | 30;
type AnalyticsData = {
  sessions: Tables<"work_sessions">[]; locations: Tables<"device_locations">[];
  risks: Tables<"risk_scores">[]; alerts: Tables<"alerts">[];
  devices: Tables<"devices">[]; people: Tables<"haenyeo">[];
};

function since(period: Period) { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (period - 1)); return date.toISOString(); }
function distanceKm(a: Tables<"device_locations">, b: Tables<"device_locations">) {
  const r = 6371; const dLat = (b.latitude - a.latitude) * Math.PI / 180; const dLon = (b.longitude - a.longitude) * Math.PI / 180;
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * Math.PI / 180) * Math.cos(b.latitude * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}
function totalDistance(rows: AnalyticsData["locations"]) {
  const groups = Map.groupBy([...rows].sort((a, b) => a.measured_at.localeCompare(b.measured_at)), (row) => row.device_id);
  return [...groups.values()].reduce((sum, points) => sum + points.slice(1).reduce((value, point, index) => value + distanceKm(points[index], point), 0), 0);
}
function durationHours(row: Tables<"work_sessions">) { return Math.max(0, (Date.parse(row.ended_at ?? new Date().toISOString()) - Date.parse(row.started_at)) / 3_600_000); }

export function AnalyticsDashboard() {
  const [period, setPeriod] = useState<Period>(7); const [data, setData] = useState<AnalyticsData | null>(null); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const client = getBrowserClient(); const from = since(period);
    const [sessions, locations, risks, alerts, devices, people] = await Promise.all([
      client.from("work_sessions").select("*").gte("started_at", from).order("started_at", { ascending: false }),
      client.from("device_locations").select("*").gte("measured_at", from).order("measured_at"),
      client.from("risk_scores").select("*").gte("calculated_at", from).order("calculated_at"),
      client.from("alerts").select("*").gte("occurred_at", from).order("occurred_at", { ascending: false }),
      client.from("devices").select("*").order("device_code"), client.from("haenyeo").select("*").order("display_name"),
    ]);
    const failed = [sessions, locations, risks, alerts, devices, people].find((result) => result.error)?.error;
    if (failed) { setError(failed.message); return; }
    setError(null); setData({ sessions: sessions.data ?? [], locations: locations.data ?? [], risks: risks.data ?? [], alerts: alerts.data ?? [], devices: devices.data ?? [], people: people.data ?? [] });
  }, [period]);
  useEffect(() => {
    // The query synchronizes this client view with the authenticated RLS scope.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  const metrics = useMemo(() => {
    if (!data) return null; const today = since(1); const todaySessions = data.sessions.filter((row) => row.started_at >= today);
    const batteries = data.devices.flatMap((row) => row.battery_level === null ? [] : [row.battery_level]);
    return { todayPeople: new Set(todaySessions.map((row) => row.haenyeo_id)).size, averageHours: data.sessions.length ? data.sessions.reduce((sum, row) => sum + durationHours(row), 0) / data.sessions.length : 0, distance: totalDistance(data.locations), connection: data.devices.length ? data.devices.filter((row) => row.status === "online").length / data.devices.length * 100 : 0, battery: batteries.length ? batteries.reduce((a, b) => a + b, 0) / batteries.length : 0 };
  }, [data]);
  const name = (id: string) => data?.people.find((person) => person.id === id)?.display_name ?? id;
  const cards: Array<{ label: string; value: string; icon: LucideIcon }> = data && metrics ? [
    { label: "오늘 작업 인원", value: `${metrics.todayPeople}명`, icon: UsersRound }, { label: "평균 작업시간", value: `${metrics.averageHours.toFixed(1)}시간`, icon: Clock3 },
    { label: "활동 세션", value: `${data.sessions.length}건`, icon: Waves }, { label: "총 이동거리", value: `${metrics.distance.toFixed(1)}km`, icon: MapPinned },
    { label: "알림 발생", value: `${data.alerts.length}건`, icon: BellRing }, { label: "장치 연결률", value: `${metrics.connection.toFixed(0)}%`, icon: Radio },
    { label: "평균 배터리", value: data.devices.length ? `${metrics.battery.toFixed(0)}%` : "데이터 없음", icon: BatteryCharging }, { label: "위험점수 기록", value: `${data.risks.length}건`, icon: ShieldAlert },
  ] : [];
  return <div className={styles.page}>
    <div className={styles.period}>{([1, 7, 30] as const).map((value) => <button type="button" className={period === value ? styles.selected : undefined} onClick={() => setPeriod(value)} key={value}>{value === 1 ? "오늘" : `최근 ${value}일`}</button>)}</div>
    {error && <section className={styles.panel}><div className={styles.panelTitle}><div><h2>데이터를 조회할 수 없습니다</h2><p>RLS 조직 권한과 로그인 세션을 확인하세요. {error}</p></div></div></section>}
    {data && metrics && <><section className={styles.stats}>
      {cards.map(({ label, value, icon: Icon }) => <article className={styles.statCard} key={label}><span className={styles.statIcon}><Icon /></span><div><p>{label}</p><strong>{value}</strong><small>Supabase 실데이터 · RLS 범위</small></div></article>)}
    </section><section className={styles.panel}><div className={styles.panelTitle}><div><h2>사용자별 최근 작업 이력</h2><p>데이터가 없으면 빈 목록으로 표시됩니다.</p></div></div><div className={styles.tableWrap}><table><thead><tr><th>사용자</th><th>시작</th><th>종료</th><th>시간</th><th>상태</th><th>안전귀환</th></tr></thead><tbody>{data.sessions.slice(0, 30).map((row) => <tr key={row.id}><td><b>{name(row.haenyeo_id)}</b></td><td>{new Date(row.started_at).toLocaleString("ko-KR")}</td><td>{row.ended_at ? new Date(row.ended_at).toLocaleString("ko-KR") : "진행 중"}</td><td>{durationHours(row).toFixed(1)}시간</td><td>{row.status}</td><td>{row.returned_safely === null ? "데이터 없음" : row.returned_safely ? "예" : "아니오"}</td></tr>)}</tbody></table></div></section></>}
  </div>;
}
