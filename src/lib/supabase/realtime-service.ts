"use client";

import type { RealtimeChannel, RealtimePostgresChangesPayload, SupabaseClient } from "@supabase/supabase-js";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/types/supabase";

export type RealtimeConnectionState = "connecting" | "live" | "reconnecting" | "polling" | "failed";
export type RealtimeTable = "device_locations" | "risk_scores" | "alerts" | "devices";
export type RealtimeSnapshot = Readonly<{ state: RealtimeConnectionState; lastReceivedAt: string | null; revision: number }>;
type ChangePayload = RealtimePostgresChangesPayload<Record<string, unknown>>;
type Listener = () => void;

const EVENT_TIME_FIELDS: Record<RealtimeTable, readonly string[]> = {
  device_locations: ["measured_at", "created_at"], risk_scores: ["calculated_at", "created_at"],
  alerts: ["updated_at", "occurred_at", "created_at"], devices: ["updated_at", "last_communicated_at", "created_at"],
};

export const INITIAL_REALTIME_SNAPSHOT: RealtimeSnapshot = Object.freeze({
  state: "connecting",
  lastReceivedAt: null,
  revision: 0,
});

export function updateRealtimeSnapshot(current: RealtimeSnapshot, next: Partial<RealtimeSnapshot>): RealtimeSnapshot {
  const state = next.state ?? current.state;
  const lastReceivedAt = next.lastReceivedAt === undefined ? current.lastReceivedAt : next.lastReceivedAt;
  const revision = next.revision ?? current.revision;
  if (state === current.state && lastReceivedAt === current.lastReceivedAt && revision === current.revision) return current;
  return Object.freeze({ state, lastReceivedAt, revision });
}

export function eventIdentity(table: RealtimeTable, payload: ChangePayload): { key: string; entityKey: string; timestamp: number } | null {
  const row = (Object.keys(payload.new).length > 0 ? payload.new : payload.old) as Record<string, unknown>;
  const id = typeof row.id === "string" ? row.id : null;
  if (!id) return null;
  const rawTime = EVENT_TIME_FIELDS[table].map((field) => row[field]).find((value) => typeof value === "string");
  const parsed = typeof rawTime === "string" ? Date.parse(rawTime) : Date.now();
  const timestamp = Number.isFinite(parsed) ? parsed : Date.now();
  const streamEntity = table === "device_locations" && typeof row.device_id === "string"
    ? row.device_id
    : table === "risk_scores" && typeof row.haenyeo_id === "string" ? row.haenyeo_id : id;
  return { key: `${table}:${id}:${payload.eventType}:${timestamp}`, entityKey: `${table}:${streamEntity}`, timestamp };
}

class HaeonRealtimeService {
  private channel: RealtimeChannel | null = null;
  private listeners = new Set<Listener>();
  private seen = new Map<string, number>();
  private newestByEntity = new Map<string, number>();
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private snapshot: RealtimeSnapshot = INITIAL_REALTIME_SNAPSHOT;
  constructor(private readonly client: SupabaseClient<Database> = getBrowserClient()) {}

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => INITIAL_REALTIME_SNAPSHOT;
  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    void this.ensureChannel();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stopTimer = setTimeout(() => { if (this.listeners.size === 0) void this.stop(); }, 250);
    };
  };

  private emit(next: Partial<RealtimeSnapshot>) {
    const snapshot = updateRealtimeSnapshot(this.snapshot, next);
    if (snapshot === this.snapshot) return;
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }
  private async ensureChannel() {
    if (this.channel) return;
    const { data, error } = await this.client.auth.getSession();
    if (error || !data.session) { this.emit({ state: "failed" }); return; }
    await this.client.realtime.setAuth(data.session.access_token);
    if (this.listeners.size === 0 || this.channel) return;
    // Postgres Changes applies the subscriber's JWT and table RLS policies.
    const channel = this.client.channel("haeon-safe:authorized-changes");
    const bind = (event: "INSERT" | "UPDATE", table: RealtimeTable) => channel.on("postgres_changes", { event, schema: "public", table }, (payload) => this.handleChange(table, payload as ChangePayload));
    bind("INSERT", "device_locations"); bind("INSERT", "risk_scores"); bind("INSERT", "alerts"); bind("UPDATE", "alerts"); bind("UPDATE", "devices");
    this.channel = channel;
    channel.subscribe((status) => {
      if (this.channel !== channel) return;
      if (status === "SUBSCRIBED") { if (this.reconnectTimer) clearTimeout(this.reconnectTimer); this.emit({ state: "live", revision: this.snapshot.revision + 1 }); }
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { this.emit({ state: "polling" }); this.scheduleReconnect(channel); }
      else if (status === "CLOSED" && this.listeners.size > 0) { this.emit({ state: navigator.onLine ? "reconnecting" : "polling" }); this.scheduleReconnect(channel); }
    });
  }
  private handleChange(table: RealtimeTable, payload: ChangePayload) {
    const identity = eventIdentity(table, payload);
    if (!identity || this.seen.has(identity.key) || identity.timestamp < (this.newestByEntity.get(identity.entityKey) ?? 0)) return;
    const now = Date.now();
    this.newestByEntity.set(identity.entityKey, identity.timestamp); this.seen.set(identity.key, now);
    for (const [key, seenAt] of this.seen) if (now - seenAt > 300_000) this.seen.delete(key);
    this.emit({ lastReceivedAt: new Date(now).toISOString(), revision: this.snapshot.revision + 1 });
  }
  private scheduleReconnect(channel: RealtimeChannel) {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(async () => {
      if (this.channel !== channel || this.listeners.size === 0) return;
      this.channel = null; await this.client.removeChannel(channel); this.emit({ state: "reconnecting" }); void this.ensureChannel();
    }, 2_000);
  }
  private async stop() {
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    const channel = this.channel; this.channel = null;
    if (channel) await this.client.removeChannel(channel);
  }
}

export const haeonRealtime = new HaeonRealtimeService();
