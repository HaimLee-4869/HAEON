"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { haeonRealtime, type RealtimeSnapshot } from "@/lib/supabase/realtime-service";

const RealtimeContext = createContext<RealtimeSnapshot | null>(null);
const subscribe = haeonRealtime.subscribe;
const getSnapshot = haeonRealtime.getSnapshot;
const getServerSnapshot = haeonRealtime.getServerSnapshot;

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return <RealtimeContext value={snapshot}>{children}</RealtimeContext>;
}
export function useRealtimeStatus() {
  const value = useContext(RealtimeContext);
  if (!value) throw new Error("useRealtimeStatus must be used inside RealtimeProvider");
  return value;
}
