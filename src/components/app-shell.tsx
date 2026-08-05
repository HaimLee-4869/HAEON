import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { MonitoringDashboard } from "@/components/monitoring-dashboard";

export function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <Topbar />
        <div className="content-area">
          <MonitoringDashboard />
        </div>
      </main>
    </div>
  );
}
