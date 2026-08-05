import {
  CloudRainWind,
  Droplets,
  Gauge,
  Radio,
  Thermometer,
  Waves,
  Wind,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { RiskMapPanel } from "@/components/risk-map-panel";
import { connectionRows, riskAlerts, riskUpdateTime } from "@/data/risk-prediction";
import type { RiskAlert } from "@/data/risk-prediction";

export function RiskAlertItem({ alert }: { alert: RiskAlert }) {
  const Icon = alert.icon;
  return (
    <article className={`risk-alert-item ${alert.tone}${alert.selected ? " selected" : ""}`}>
      <div className="risk-alert-heading">
        <strong><Icon aria-hidden="true" />{alert.title}</strong>
        <time>{alert.time}</time>
      </div>
      <p>{alert.lines.map((line) => <span key={line}>{line}</span>)}<b>{alert.level}</b></p>
    </article>
  );
}

export function RiskAlertList() {
  return (
    <section className="panel risk-alert-list">
      <div className="panel-header"><h2>실시간 알림 <span className="alert-count">5</span></h2><button type="button">전체보기 ›</button></div>
      <div className="risk-alert-items">{riskAlerts.map((alert) => <RiskAlertItem alert={alert} key={alert.title} />)}</div>
    </section>
  );
}

export function RiskSummaryCard() {
  return (
    <section className="panel risk-detail-summary">
      <div className="compact-card-header"><h2>AI 위험 예측 요약</h2><button type="button">더보기 ›</button></div>
      <div className="risk-detail-content">
        <div className="risk-detail-copy"><small>현재 위험도</small><h3>높음 ↑</h3><p>오후 시간대 위험도 상승 예상<br />{riskUpdateTime}</p></div>
        <div className="risk-gauge danger-gauge"><strong>78%</strong></div>
      </div>
    </section>
  );
}

type EnvironmentItem = { label: string; value: string; icon: LucideIcon; danger?: boolean };
const environmentItems: EnvironmentItem[] = [
  { label: "기상", value: "풍랑주의보", icon: CloudRainWind, danger: true },
  { label: "파고", value: "2.5 m", icon: Waves },
  { label: "수온", value: "18.3 ℃", icon: Thermometer },
  { label: "조류", value: "1.2 knot", icon: Droplets },
  { label: "풍속", value: "8.4 m/s", icon: Wind },
];

export function MarineEnvironmentCard() {
  return (
    <section className="panel risk-info-card">
      <div className="panel-header"><h2>주요 해양환경 정보</h2><button type="button">더보기 ›</button></div>
      <div className="environment-list">
        {environmentItems.map(({ label, value, icon: Icon, danger }) => (
          <div className="environment-row" key={label}><span><Icon aria-hidden="true" />{label}</span><b className={danger ? "danger" : undefined}>{value}</b></div>
        ))}
      </div>
      <time className="card-update-time">{riskUpdateTime}</time>
    </section>
  );
}

export function DeviceConnectionCard() {
  return (
    <section className="panel risk-info-card">
      <div className="panel-header"><h2>연결 상태 및 통신</h2><button type="button">더보기 ›</button></div>
      <div className="connection-list">
        {connectionRows.map(({ label, value, tone }, index) => (
          <div className="device-row" key={label}>
            <span>{index === 0 ? <Gauge /> : <Radio />} {label}</span><b className={tone}>{value}</b>
          </div>
        ))}
      </div>
      <time className="card-update-time">{riskUpdateTime}</time>
    </section>
  );
}

export function RiskPredictionDashboard() {
  return (
    <div className="risk-dashboard-grid">
      <RiskAlertList />
      <RiskMapPanel />
      <div className="risk-right-stack">
        <RiskSummaryCard />
        <MarineEnvironmentCard />
        <DeviceConnectionCard />
      </div>
    </div>
  );
}
