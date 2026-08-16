import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { createRepositories, resolveRepositoryMode } from "@/lib/repositories/repository-factory";
import { RepositoryError, toRepositoryError } from "@/lib/repositories/repository-errors";
import {
  SupabaseMonitoringRepository,
  SupabaseRepositoryDataGateway,
  SupabaseRiskRepository,
  type RepositoryDataGateway,
} from "@/lib/repositories/supabase-repositories";
import type { Database } from "@/types/supabase";

const data = {
  organizations: [{ id: "org-1", name: "제주 어촌계", type: "fishery_cooperative", region: "제주 동부", created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-01T00:00:00Z" }],
  haenyeo: [{ id: "person-1", organization_id: "org-1", user_code: "AMA-0001", display_name: "김해녀", user_type: "haenyeo", status: "active", activity_region: "제주 동부", emergency_contact: null, created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-01T00:00:00Z" }],
  devices: [{ id: "device-1", device_code: "DEV-1", device_type: "wearable", network_type: "lte", status: "online", battery_level: 80, assigned_haenyeo_id: "person-1", last_communicated_at: "2026-08-06T01:00:00Z", created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-01T00:00:00Z" }],
  locations: [{ id: "location-1", device_id: "device-1", haenyeo_id: "person-1", latitude: 33.4, longitude: 126.8, location: null, speed_kmh: 1.25, activity_status: "diving", measured_at: "2026-08-06T01:01:00Z", created_at: "2026-08-06T01:01:00Z", emergency_button: false, raw_payload: null, sequence_number: null, signal_strength: null }],
  sessions: [{ id: "session-1", haenyeo_id: "person-1", device_id: "device-1", started_at: "2026-08-06T00:00:00Z", ended_at: null, departure_location: null, returned_safely: null, status: "active", created_at: "2026-08-06T00:00:00Z", updated_at: "2026-08-06T00:00:00Z" }],
  riskScores: [{ id: "risk-1", haenyeo_id: "person-1", device_id: "device-1", score: 88, level: "danger", factors: { waveHeightM: 2.7, weatherAlert: "wave_warning", isInDangerZone: true, plannedWorkEndAt: "2026-08-06T01:01:30Z" }, calculated_at: "2026-08-06T01:02:00Z", created_at: "2026-08-06T01:02:00Z" }],
  alerts: [{ id: "alert-1", haenyeo_id: "person-1", device_id: "device-1", assigned_profile_id: null, type: "danger_zone", severity: "danger", title: "위험구역 접근", message: "즉시 확인 필요", location: null, status: "open", occurred_at: "2026-08-06T01:03:00Z", acknowledged_at: null, response_started_at: null, resolved_at: null, created_at: "2026-08-06T01:03:00Z", updated_at: "2026-08-06T01:03:00Z" }],
} satisfies Awaited<ReturnType<RepositoryDataGateway["load"]>>;

const gateway: RepositoryDataGateway = { async load() { return data; } };

describe("Supabase repositories", () => {
  it("converts live-schema rows to monitoring domain values", async () => {
    const snapshot = await new SupabaseMonitoringRepository(gateway).getMonitoringSnapshot();
    expect(snapshot.users).toHaveLength(1);
    expect(snapshot.users[0]).toMatchObject({
      id: "AMA-0001", name: "김해녀", type: "해녀", status: "danger",
      statusLabel: "위험", location: "제주 동부", speed: "1.3 km/h", activity: "diving",
    });
  });

  it("converts latest risk rows and alerts to risk domain values", async () => {
    const snapshot = await new SupabaseRiskRepository(gateway).getRiskSnapshot();
    expect(snapshot.markers[0]).toMatchObject({ id: "risk-1", level: "위험", status: "danger", warning: true });
    expect(snapshot.alerts[0]).toMatchObject({
      id: "alert-1", tone: "red", icon: "alert", markerId: "risk-1",
      riskInput: {
        waveHeightM: 2.7, weatherAlert: "wave_warning", isInDangerZone: true,
        workSessionStatus: "active", plannedWorkEndAt: "2026-08-06T01:01:30Z",
        lastCommunicationAt: "2026-08-06T01:00:00Z",
        hasAssignedDevice: true,
      },
    });
    expect(snapshot.updatedAtLabel).toContain("업데이트");
  });

  it("does not reuse a completed session end as an active planned end", async () => {
    const completedGateway: RepositoryDataGateway = {
      async load() {
        return {
          ...data,
          sessions: [{ ...data.sessions[0], status: "completed", ended_at: "2026-08-06T01:00:00Z", returned_safely: true }],
          riskScores: [{ ...data.riskScores[0], factors: {} }],
        };
      },
    };
    const snapshot = await new SupabaseRiskRepository(completedGateway).getRiskSnapshot();
    expect(snapshot.alerts[0]?.riskInput).toMatchObject({
      workSessionStatus: null, workStartedAt: null, plannedWorkEndAt: null, workEndedAt: null,
    });
  });

  it("derives map and user levels from the common score thresholds", async () => {
    const mismatchedGateway: RepositoryDataGateway = {
      async load() {
        return {
          ...data,
          riskScores: [{ ...data.riskScores[0], score: 23, level: "safe" as const }],
        };
      },
    };
    const monitoring = await new SupabaseMonitoringRepository(mismatchedGateway).getMonitoringSnapshot();
    const risk = await new SupabaseRiskRepository(mismatchedGateway).getRiskSnapshot();
    expect(monitoring.users[0]).toMatchObject({ riskScore: 23, status: "caution", statusLabel: "주의" });
    expect(risk.markers[0]).toMatchObject({ score: 23, status: "caution", level: "주의" });
  });

  it("keeps mock as the default and supports explicit selection", () => {
    expect(resolveRepositoryMode(undefined)).toBe("mock");
    expect(createRepositories({ mode: "mock" }).monitoring).toBeDefined();
    expect(() => createRepositories({ mode: "supabase" })).toThrowError(RepositoryError);
  });

  it("maps PostgREST RLS failures to ACCESS_DENIED", () => {
    const error = toRepositoryError({
      code: "42501", message: "new row violates row-level security policy", details: "", hint: "", name: "PostgrestError",
      toJSON() { return { name: this.name, code: this.code, message: this.message, details: this.details, hint: this.hint }; },
    }, "알림");
    expect(error.code).toBe("ACCESS_DENIED");
    expect(error.message).toContain("RLS");
  });
});

function emptyOrganizationClient(authenticated: boolean): SupabaseClient<Database> {
  const query = {
    select() { return this; },
    order() { return Promise.resolve({ data: [], error: null }); },
  };
  return {
    from() { return query; },
    auth: {
      getUser() {
        return Promise.resolve({
          data: { user: authenticated ? { id: "user-1" } : null },
          error: authenticated ? null : new Error("Auth session missing"),
        });
      },
    },
  } as unknown as SupabaseClient<Database>;
}

describe("RLS empty-result detection", () => {
  it("returns a clear access error for an authenticated user without an allowed organization", async () => {
    const source = new SupabaseRepositoryDataGateway(emptyOrganizationClient(true));
    await expect(source.load()).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  });

  it("distinguishes a missing session from RLS denial", async () => {
    const source = new SupabaseRepositoryDataGateway(emptyOrganizationClient(false));
    await expect(source.load()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });
});
