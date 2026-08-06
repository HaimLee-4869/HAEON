"use client";

import { useMemo, useState } from "react";
import { Bell, CircleAlert, CloudRainWind, Droplets, Gauge, Radio, RefreshCw, Thermometer, UserRoundCheck, Waves, Wind } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { RiskMapPanel } from "@/components/risk-map-panel";
import { PublicDataStatus } from "@/components/public-data-status";
import { usePublicData } from "@/hooks/use-public-data";
import type { MarineDashboardData, PublicDataIssue, PublicDataLoadStatus } from "@/lib/public-data/dashboard-types";
import type { LevelFilter, RegionFilter, TargetFilter } from "@/components/risk-map-panel";
import { connectionRows, riskAlerts, riskUpdateTime } from "@/data/risk-data";
import { calculateRisk } from "@/domain/risk/risk-engine";
import type { RiskLevel as CalculatedRiskLevel, RiskResult } from "@/domain/risk/risk-types";
import type { RiskAlert, RiskIconName, RiskSummary } from "@/types/risk";

const alertIcons: Record<RiskIconName, LucideIcon> = { alert: CircleAlert, weather: CloudRainWind, idle: Bell, safe: UserRoundCheck, update: RefreshCw };
const riskLevelLabels: Record<CalculatedRiskLevel, RiskSummary["label"]> = { safe: "안전", caution: "주의", warning: "경고", danger: "높음" };

function toRiskSummary(result: RiskResult): RiskSummary {
  return {
    score: result.score,
    label: riskLevelLabels[result.level],
    description: result.factors.length > 0 ? `위험요인 ${result.factors.length}개 감지` : "현재 감지된 위험요인 없음",
    factors: result.factors.map((factor) => `${factor.description} (+${factor.score})`),
  };
}

export function RiskAlertItem({ alert, selected, onSelect }: { alert: RiskAlert; selected: boolean; onSelect: () => void }) {
  const Icon = alertIcons[alert.icon];
  const result = calculateRisk(alert.riskInput);
  return (
    <button type="button" className={`risk-alert-item ${alert.tone}${selected ? " selected" : ""}`} aria-pressed={selected} onClick={onSelect}>
      <span className="risk-alert-heading"><strong><Icon aria-hidden="true" />{alert.title}</strong><time>{alert.time}</time></span>
      <span className="risk-alert-description">{alert.lines.map((line) => <span key={line}>{line}</span>)}<b>위험도 : {riskLevelLabels[result.level]} ({result.score})</b></span>
    </button>
  );
}

export function RiskAlertList({ selectedId, onSelect }: { selectedId: string; onSelect: (alert: RiskAlert) => void }) {
  return (
    <section className="panel risk-alert-list">
      <div className="panel-header"><h2>실시간 알림 <span className="alert-count">5</span></h2><button type="button" disabled>전체보기 ›</button></div>
      <div className="risk-alert-items">{riskAlerts.map((alert) => <RiskAlertItem alert={alert} selected={alert.id === selectedId} onSelect={() => onSelect(alert)} key={alert.id} />)}</div>
    </section>
  );
}

export function RiskSummaryCard({ summary }: { summary: RiskSummary }) {
  const tone = summary.label === "안전" ? "safe" : summary.label === "주의" ? "caution" : summary.label === "경고" ? "warning" : "danger";
  return (
    <section className="panel risk-detail-summary">
      <div className="compact-card-header"><h2>AI 위험 예측 요약</h2><button type="button" disabled>더보기 ›</button></div>
      <div className="risk-detail-content">
        <div className={`risk-detail-copy ${tone}`}><small>현재 위험도</small><h3>{summary.label}{summary.score >= 50 ? " ↑" : ""}</h3><p>{summary.description}<br />{summary.factors.slice(0, 2).join(" · ") || "정상 범위"}<br />{riskUpdateTime}</p></div>
        <div className={`risk-gauge dynamic-risk-gauge ${tone}`} style={{ "--risk-score": `${summary.score}%` } as React.CSSProperties}><strong>{summary.score}%</strong></div>
      </div>
    </section>
  );
}

function value(number: number | null, unit: string, digits = 1): string { return number === null ? "—" : `${number.toFixed(digits)} ${unit}`; }
function tideLabel(marine: MarineDashboardData): string {
  if (marine.nextTides.length === 0) return "—";
  return marine.nextTides.map((event) => `${event.type === "high" ? "고조" : "저조"} ${new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(event.at))}`).join(" · ");
}

export function MarineEnvironmentCard({ marine, status, issues }: { marine: MarineDashboardData; status: PublicDataLoadStatus; issues: readonly PublicDataIssue[] }) {
  const fields: Array<{ label: string; value: string; icon: LucideIcon; danger?: boolean }> = [
    { label: "기상특보", value: marine.weatherAlertTitle, icon: CloudRainWind, danger: marine.weatherAlert !== "none" },
    { label: "풍속", value: value(marine.windSpeedMps, "m/s"), icon: Wind },
    { label: "파고 · 파주기", value: `${value(marine.waveHeightM, "m")} · ${value(marine.wavePeriodSeconds, "s")}`, icon: Waves },
    { label: "수온", value: value(marine.waterTemperatureC, "℃"), icon: Thermometer },
    { label: "유향 · 유속", value: `${value(marine.currentDirectionDegrees, "°", 0)} · ${value(marine.currentSpeedCms, "cm/s")}`, icon: Droplets },
    { label: "다음 조석", value: tideLabel(marine), icon: Gauge },
    { label: "해상예보", value: marine.marineForecast, icon: CloudRainWind },
  ];
  return (
    <section className="panel risk-info-card">
      <div className="panel-header"><h2>주요 해양환경 정보</h2><PublicDataStatus status={status} issues={issues} /></div>
      <div className="environment-list">{fields.map(({ label, value: displayValue, icon: Icon, danger }) => <div className="environment-row" key={label}><span><Icon aria-hidden="true" />{label}</span><b className={danger ? "danger" : undefined} title={displayValue}>{displayValue}</b></div>)}</div>
      <time className="card-update-time">관측 {marine.observedAt ? new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(marine.observedAt)) : "—"}</time>
    </section>
  );
}

export function DeviceConnectionCard() {
  return (
    <section className="panel risk-info-card">
      <div className="panel-header"><h2>연결 상태 및 통신</h2><button type="button" disabled>더보기 ›</button></div>
      <div className="connection-list">{connectionRows.map(({ label, value, tone }, index) => <div className="device-row" key={label}><span>{index === 0 ? <Gauge /> : <Radio />}{label}</span><b className={tone}>{value}</b></div>)}</div>
      <time className="card-update-time">{riskUpdateTime}</time>
    </section>
  );
}

export function RiskPredictionDashboard() {
  const [selectedAlert, setSelectedAlert] = useState<RiskAlert>(riskAlerts[0]);
  const [targetFilter, setTargetFilter] = useState<TargetFilter>("전체");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("전체 지역");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("전체 위험도");
  const { marine, riskInput: publicRiskInput, status, issues } = usePublicData();
  const combinedRiskInput = useMemo(() => ({ ...selectedAlert.riskInput, ...publicRiskInput }), [selectedAlert, publicRiskInput]);
  const riskSummary = useMemo(() => toRiskSummary(calculateRisk(combinedRiskInput)), [combinedRiskInput]);

  return (
    <div className="risk-dashboard-grid">
      <RiskAlertList selectedId={selectedAlert.id} onSelect={setSelectedAlert} />
      <RiskMapPanel targetFilter={targetFilter} regionFilter={regionFilter} levelFilter={levelFilter} selectedMarkerId={selectedAlert.markerId} onTargetChange={setTargetFilter} onRegionChange={setRegionFilter} onLevelChange={setLevelFilter} />
      <div className="risk-right-stack"><RiskSummaryCard summary={riskSummary} /><MarineEnvironmentCard marine={marine} status={status} issues={issues} /><DeviceConnectionCard /></div>
    </div>
  );
}
