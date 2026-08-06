"use client";

import {
  Bell,
  Building2,
  CircleAlert,
  Clock3,
  FishSymbol,
  Landmark,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { MonitoringMap } from "@/components/monitoring-map";
import { PublicDataStatus } from "@/components/public-data-status";
import { usePublicData } from "@/hooks/use-public-data";
import { calculateRisk } from "@/domain/risk/risk-engine";
import { useMonitoringSnapshot } from "@/hooks/use-monitoring-snapshot";
import { RepositoryState } from "@/components/repository-state";

type Metric = {
  label: string;
  value: string;
  unit: string;
  change: string;
  tone?: "safe" | "danger" | "info" | "brand";
};

const defaultMetrics: Metric[] = [
  { label: "모니터링 사용자", value: "128", unit: "명", change: "▲ 12명 전일 대비" },
  { label: "활동 중", value: "98", unit: "명", change: "▲ 8명 전일 대비", tone: "safe" },
  { label: "위험 감지", value: "7", unit: "건", change: "▲ 3건 전일 대비", tone: "danger" },
  { label: "알림 발송", value: "23", unit: "건", change: "▲ 5건 전일 대비", tone: "info" },
  { label: "AI 예측 정확도", value: "91.2", unit: "%", change: "▲ 2.4% 전월 대비", tone: "brand" },
];

type Alert = {
  title: string;
  description: string;
  time: string;
  tone: "red" | "orange" | "blue";
  icon: LucideIcon;
};

const staticAlerts: Alert[] = [
  { title: "위험구역 접근 감지", description: "사용자 AMA-0321", time: "10:18", tone: "orange", icon: Bell },
  { title: "장시간 활동 없음", description: "사용자 AMA-0178 · 30분 이상", time: "10:10", tone: "blue", icon: Clock3 },
];

const organizations: Array<{ label: string; icon: LucideIcon; tone: string }> = [
  { label: "해양수산부", icon: Landmark, tone: "ministry" },
  { label: "해양경찰청", icon: ShieldCheck, tone: "coastguard" },
  { label: "지자체", icon: Building2, tone: "local" },
  { label: "어촌계", icon: FishSymbol, tone: "fishery" },
  { label: "가족·보호자", icon: UsersRound, tone: "family" },
];

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <article className="metric-card">
      <div className="metric-label">{metric.label}</div>
      <div className={`metric-value${metric.tone ? ` ${metric.tone}` : ""}`}>
        {metric.value}<span>{metric.unit}</span>
      </div>
      <div className="metric-change">{metric.change}</div>
    </article>
  );
}

function AlertItem({ alert }: { alert: Alert }) {
  const Icon = alert.icon;
  return (
    <article className="alert-item">
      <div className={`alert-icon ${alert.tone}`}><Icon aria-hidden="true" /></div>
      <div className="alert-copy"><strong>{alert.title}</strong><span>{alert.description}</span></div>
      <time>{alert.time}</time>
    </article>
  );
}

export function MonitoringDashboard() {
  const snapshot = useMonitoringSnapshot();
  const { marine, riskInput, status, issues } = usePublicData();
  const risk = calculateRisk(riskInput);
  const riskLabel = { safe: "안전", caution: "주의", warning: "경고", danger: "위험" }[risk.level];
  const updateTime = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(marine.updatedAt));
  if (!snapshot.data && snapshot.status !== "ready") return <RepositoryState status={snapshot.status} error={snapshot.error} onRetry={snapshot.refresh} />;
  const users = snapshot.data?.users ?? [];
  const latestDatabaseRisk = users.reduce<(typeof users)[number] | null>((latest, user) => user.riskScore !== null && user.riskScore !== undefined && (!latest || (user.riskScore ?? -1) > (latest.riskScore ?? -1)) ? user : latest, null);
  const displayedRiskScore = latestDatabaseRisk?.riskScore ?? risk.score;
  const displayedRiskLabel = latestDatabaseRisk ? latestDatabaseRisk.statusLabel : riskLabel;
  const dbAlerts = snapshot.data?.alerts.filter((item) => item.status === "open") ?? [];
  const metrics: Metric[] = [
    { label: "모니터링 사용자", value: String(users.length), unit: "명", change: "RLS 조회 범위" },
    { label: "활동 중", value: String(users.filter((user) => user.activity !== "idle" && user.status !== "offline").length), unit: "명", change: "최신 위치 기준", tone: "safe" },
    { label: "위험 감지", value: String(users.filter((user) => user.status === "warning" || user.status === "danger").length), unit: "건", change: "최신 위험점수 기준", tone: "danger" },
    { label: "열린 알림", value: String(dbAlerts.length), unit: "건", change: "미해결 알림", tone: "info" },
    defaultMetrics[4],
  ];
  const alerts: Alert[] = [
    { title: marine.weatherAlert === "none" ? "기상특보 현황" : "기상특보 발효", description: marine.weatherAlertTitle, time: updateTime, tone: marine.weatherAlert === "none" ? "blue" : "red", icon: CircleAlert },
    ...dbAlerts.slice(0, 2).map((item) => ({ title: item.title, description: item.message, time: new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(item.occurredAt)), tone: item.severity === "danger" ? "red" as const : "orange" as const, icon: Bell })),
    ...(dbAlerts.length === 0 ? staticAlerts : []),
  ];
  return (
    <div className="dashboard-grid">
      <div className="dashboard-left-stack">
        <MonitoringMap users={users} />
        <section className="panel summary-panel">
          <div className="panel-header"><h2>주요 현황 요약</h2></div>
          <div className="metrics-grid">
            {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
          </div>
        </section>
      </div>

      <div className="dashboard-right-stack">
        <section className="panel risk-summary-card">
          <h2>AI 위험 예측 <PublicDataStatus status={status} issues={issues} /></h2>
          <div className="risk-summary-content">
            <div className="risk-gauge dynamic-dashboard-gauge" style={{ "--risk-score": `${displayedRiskScore}%` } as React.CSSProperties}><strong>{displayedRiskScore}%</strong></div>
            <div className="risk-summary-copy">
              <small>위험 가능성</small>
              <h3>{displayedRiskLabel} 단계</h3>
              <p>{risk.factors[0]?.description ?? marine.marineForecast}<br />업데이트 {updateTime}</p>
            </div>
          </div>
        </section>

        <section className="panel alerts-panel">
          <div className="panel-header"><h2>실시간 알림</h2><button type="button">더보기 ›</button></div>
          <div className="alerts-list">
            {alerts.map((alert) => <AlertItem key={`${alert.title}-${alert.time}`} alert={alert} />)}
          </div>
        </section>

        <section className="panel organizations-panel">
          <div className="panel-header"><h2>데이터 연계 기관</h2><button type="button">더보기 ›</button></div>
          <div className="organization-icons">
            {organizations.map(({ label, icon: Icon, tone }) => (
              <div className="organization-icon" key={label}>
                <div className={`organization-bubble ${tone}`}><Icon aria-hidden="true" /></div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
