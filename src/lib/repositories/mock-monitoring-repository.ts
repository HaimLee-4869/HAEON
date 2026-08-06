import { monitoringUsers } from "@/data/monitoring-data";
import { defaultEnvironment, riskAlerts, riskMarkers, riskUpdateTime } from "@/data/risk-data";
import type {
  MonitoringRepository,
  MonitoringSnapshot,
  RiskRepository,
  RiskSnapshot,
} from "@/lib/repositories/monitoring-repository";

class MockMonitoringRepository implements MonitoringRepository, RiskRepository {
  async getMonitoringSnapshot(): Promise<MonitoringSnapshot> {
    return { users: monitoringUsers.map((user) => ({ ...user, dataSource: "mock" as const, position: { ...user.position } })), organizations: [], alerts: [], devices: [] };
  }

  async getRiskSnapshot(): Promise<RiskSnapshot> {
    return {
      alerts: riskAlerts.map((alert) => ({
        ...alert,
        lines: [...alert.lines],
        riskInput: {
          ...alert.riskInput,
          position: alert.riskInput.position ? { ...alert.riskInput.position } : alert.riskInput.position,
        },
        environment: { ...alert.environment },
      })),
      markers: riskMarkers.map((marker) => ({ ...marker, position: { ...marker.position } })),
      environment: { ...defaultEnvironment },
      updatedAtLabel: riskUpdateTime,
    };
  }
}

export const mockMonitoringRepository: MonitoringRepository = new MockMonitoringRepository();
export const mockRiskRepository: RiskRepository = new MockMonitoringRepository();
