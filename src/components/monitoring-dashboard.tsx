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

type Metric = {
  label: string;
  value: string;
  unit: string;
  change: string;
  tone?: "safe" | "danger" | "info" | "brand";
};

const metrics: Metric[] = [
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

const alerts: Alert[] = [
  { title: "기상특보 발효", description: "제주 남부 연안 풍랑주의보", time: "10:25", tone: "red", icon: CircleAlert },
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
  return (
    <div className="dashboard-grid">
      <div className="dashboard-left-stack">
        <MonitoringMap />
        <section className="panel summary-panel">
          <div className="panel-header"><h2>주요 현황 요약</h2></div>
          <div className="metrics-grid">
            {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
          </div>
        </section>
      </div>

      <div className="dashboard-right-stack">
        <section className="panel risk-summary-card">
          <h2>AI 위험 예측</h2>
          <div className="risk-summary-content">
            <div className="risk-gauge"><strong>64%</strong></div>
            <div className="risk-summary-copy">
              <small>위험 가능성</small>
              <h3>주의 단계</h3>
              <p>기상 악화 및 파도 높음 주의<br />업데이트 10:30 AM</p>
            </div>
          </div>
        </section>

        <section className="panel alerts-panel">
          <div className="panel-header"><h2>실시간 알림</h2><button type="button">더보기 ›</button></div>
          <div className="alerts-list">
            {alerts.map((alert) => <AlertItem key={alert.title} alert={alert} />)}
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
