export const MAP_BRIDGE_VERSION = 1 as const;
export const MARKER_TYPES = ["user", "device", "risk", "disconnected"] as const;
export const RISK_STATES = ["safe", "caution", "warning", "danger", "disconnected"] as const;

export type MarkerType = typeof MARKER_TYPES[number];
export type RiskState = typeof RISK_STATES[number];
export type BridgeMarker = { id: string; latitude: number; longitude: number; type: MarkerType; riskState: RiskState; title?: string };
export type BridgeRiskZone = { id: string; latitude: number; longitude: number; radius: number; riskState: RiskState };
export type MapStatePayload = {
  center: { latitude: number; longitude: number };
  zoom: number;
  markers: BridgeMarker[];
  riskZones: BridgeRiskZone[];
  selectedMarker: string | null;
  layers: { markers: boolean; riskZones: boolean };
};

export function kakaoMapKeyError(key: string): "KAKAO_MAP_KEY_MISSING" | null {
  return key.trim() ? null : "KAKAO_MAP_KEY_MISSING";
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const coordinate = (value: unknown): boolean =>
  record(value) && finite(value.latitude) && value.latitude >= -90 && value.latitude <= 90 && finite(value.longitude) && value.longitude >= -180 && value.longitude <= 180;

export function parseMapStateMessage(raw: unknown): MapStatePayload | null {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try { value = JSON.parse(raw); } catch { return null; }
  }
  if (!record(value) || value.version !== MAP_BRIDGE_VERSION || value.type !== "HAEON_MAP_STATE" || !record(value.payload)) return null;
  const payload = value.payload;
  if (!coordinate(payload.center) || !finite(payload.zoom) || payload.zoom < 1 || payload.zoom > 14) return null;
  if (!Array.isArray(payload.markers) || payload.markers.length > 1000 || !Array.isArray(payload.riskZones) || payload.riskZones.length > 300) return null;
  const markers: BridgeMarker[] = [];
  for (const candidate of payload.markers) {
    if (!record(candidate) || typeof candidate.id !== "string" || candidate.id.length < 1 || candidate.id.length > 128 || !coordinate(candidate)) return null;
    if (!MARKER_TYPES.includes(candidate.type as MarkerType) || !RISK_STATES.includes(candidate.riskState as RiskState)) return null;
    if (candidate.title !== undefined && (typeof candidate.title !== "string" || candidate.title.length > 200)) return null;
    markers.push({ id: candidate.id, latitude: candidate.latitude as number, longitude: candidate.longitude as number, type: candidate.type as MarkerType, riskState: candidate.riskState as RiskState, ...(candidate.title ? { title: candidate.title as string } : {}) });
  }
  const riskZones: BridgeRiskZone[] = [];
  for (const candidate of payload.riskZones) {
    if (!record(candidate) || typeof candidate.id !== "string" || candidate.id.length < 1 || candidate.id.length > 128 || !coordinate(candidate)) return null;
    if (!finite(candidate.radius) || candidate.radius <= 0 || candidate.radius > 100_000 || !RISK_STATES.includes(candidate.riskState as RiskState)) return null;
    riskZones.push({ id: candidate.id, latitude: candidate.latitude as number, longitude: candidate.longitude as number, radius: candidate.radius, riskState: candidate.riskState as RiskState });
  }
  const layers = record(payload.layers) ? payload.layers : {};
  if ((layers.markers !== undefined && typeof layers.markers !== "boolean") || (layers.riskZones !== undefined && typeof layers.riskZones !== "boolean")) return null;
  if (payload.selectedMarker !== null && payload.selectedMarker !== undefined && typeof payload.selectedMarker !== "string") return null;
  const center = payload.center as Record<string, unknown>;
  return { center: { latitude: center.latitude as number, longitude: center.longitude as number }, zoom: payload.zoom, markers, riskZones, selectedMarker: typeof payload.selectedMarker === "string" ? payload.selectedMarker : null, layers: { markers: layers.markers !== false, riskZones: layers.riskZones !== false } };
}

export function bridgeMessage(type: "ready" | "marker_press" | "map_error" | "camera_changed", payload: Record<string, unknown> = {}) {
  return { version: MAP_BRIDGE_VERSION, source: "HAEON_MAP_BRIDGE" as const, type, payload };
}
