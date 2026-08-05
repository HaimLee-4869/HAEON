"use client";

import { useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { MonitoringDashboard } from "@/components/monitoring-dashboard";
import { RiskPredictionDashboard } from "@/components/risk-prediction-dashboard";

export type DashboardView = "monitoring" | "risk";

export function AppShell() {
  const [view, setView] = useState<DashboardView>("monitoring");
  const isRiskView = view === "risk";

  return (
    <div className="app-shell">
      <Sidebar activeView={view} onViewChange={setView} />
      <main className="main-area">
        <Topbar
          title={isRiskView ? "AI 위험 예측" : "통합 관제 대시보드"}
          subtitle={isRiskView ? "실시간 해양 위험 분석 및 대응 현황" : "실시간 해양 안전 모니터링 시스템"}
        />
        <div className="content-area">
          {isRiskView ? <RiskPredictionDashboard /> : <MonitoringDashboard />}
        </div>
      </main>
    </div>
  );
}
