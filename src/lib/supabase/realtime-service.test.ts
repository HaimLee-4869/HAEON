import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ getBrowserClient: () => ({}) }));
import { eventIdentity, haeonRealtime, INITIAL_REALTIME_SNAPSHOT, updateRealtimeSnapshot } from "@/lib/supabase/realtime-service";

describe("Realtime event identity", () => {
  it("uses the row and authoritative timestamp", () => {
    const identity = eventIdentity("device_locations", {
      schema: "public", table: "device_locations", commit_timestamp: "2026-08-06T01:00:01Z",
      eventType: "INSERT", new: { id: "location-1", device_id: "device-1", measured_at: "2026-08-06T01:00:00Z" }, old: {}, errors: [],
    });
    expect(identity).toEqual({ key: "device_locations:location-1:INSERT:1785978000000", entityKey: "device_locations:device-1", timestamp: 1785978000000 });
  });
  it("uses updated_at for distinct alert updates", () => {
    const identity = eventIdentity("alerts", {
      schema: "public", table: "alerts", commit_timestamp: "2026-08-06T01:02:01Z",
      eventType: "UPDATE", new: { id: "alert-1", updated_at: "2026-08-06T01:02:00Z", status: "resolved" }, old: {}, errors: [],
    });
    expect(identity?.timestamp).toBe(Date.parse("2026-08-06T01:02:00Z"));
  });
});

describe("Realtime snapshot cache", () => {
  it("always returns one cached server snapshot matching the initial client snapshot", () => {
    expect(haeonRealtime.getServerSnapshot()).toBe(INITIAL_REALTIME_SNAPSHOT);
    expect(haeonRealtime.getServerSnapshot()).toBe(haeonRealtime.getServerSnapshot());
    expect(haeonRealtime.getSnapshot()).toBe(INITIAL_REALTIME_SNAPSHOT);
  });

  it("reuses the current immutable snapshot when values do not change", () => {
    expect(updateRealtimeSnapshot(INITIAL_REALTIME_SNAPSHOT, { state: "connecting" })).toBe(INITIAL_REALTIME_SNAPSHOT);
    const live = updateRealtimeSnapshot(INITIAL_REALTIME_SNAPSHOT, { state: "live", revision: 1 });
    expect(live).not.toBe(INITIAL_REALTIME_SNAPSHOT);
    expect(Object.isFrozen(live)).toBe(true);
    expect(updateRealtimeSnapshot(live, { state: "live", revision: 1 })).toBe(live);
  });
});
