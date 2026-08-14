"use client";

import { useEffect, useRef, useState } from "react";
import type { KakaoDrawable, KakaoMapInstance, KakaoNamespace } from "@/types/kakao-maps";
import { bridgeMessage, kakaoMapKeyError, parseMapStateMessage, type MapStatePayload, type RiskState } from "@/lib/mobile-map-bridge-contract";
import styles from "./mobile-map-bridge.module.css";

declare global {
  interface Window { ReactNativeWebView?: { postMessage(message: string): void } }
}

const colors: Record<RiskState, string> = { safe: "#1ea66a", caution: "#f5aa1c", warning: "#f07d2f", danger: "#e54242", disconnected: "#7f8797" };

function postToApp(type: "ready" | "marker_press" | "map_error" | "camera_changed", payload: Record<string, unknown> = {}) {
  window.ReactNativeWebView?.postMessage(JSON.stringify(bridgeMessage(type, payload)));
}

function loadSdk(key: string): Promise<KakaoNamespace> {
  const keyError = kakaoMapKeyError(key);
  if (keyError) return Promise.reject(new Error(keyError));
  if (window.kakao?.maps) return new Promise((resolve) => window.kakao?.maps.load(() => resolve(window.kakao as KakaoNamespace)));
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.dataset.haeonKakaoBridge = "true";
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    script.onerror = () => reject(new Error("KAKAO_SDK_LOAD_FAILED"));
    script.onload = () => {
      if (!window.kakao?.maps) { reject(new Error("KAKAO_MAPS_UNAVAILABLE")); return; }
      window.kakao.maps.load(() => resolve(window.kakao as KakaoNamespace));
    };
    document.head.appendChild(script);
  });
}

export function MobileMapBridge({ kakaoMapKey }: { kakaoMapKey: string }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<KakaoMapInstance | null>(null);
  const kakao = useRef<KakaoNamespace | null>(null);
  const drawables = useRef<KakaoDrawable[]>([]);
  const pending = useRef<MapStatePayload | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const clear = () => { drawables.current.forEach((item) => item.setMap(null)); drawables.current = []; };
    const renderState = (state: MapStatePayload) => {
      const api = kakao.current;
      const instance = map.current;
      if (!api || !instance) { pending.current = state; return; }
      clear();
      instance.setCenter(new api.maps.LatLng(state.center.latitude, state.center.longitude));
      instance.setLevel(state.zoom);
      if (state.layers.riskZones) state.riskZones.forEach((zone) => {
        const circle = new api.maps.Circle({ center: new api.maps.LatLng(zone.latitude, zone.longitude), radius: zone.radius, strokeWeight: 2, strokeColor: colors[zone.riskState], strokeOpacity: 0.9, fillColor: colors[zone.riskState], fillOpacity: 0.18 });
        circle.setMap(instance); drawables.current.push(circle);
      });
      if (state.layers.markers) state.markers.forEach((marker) => {
        const element = document.createElement("button");
        element.type = "button";
        element.className = `haeon-bridge-marker ${marker.riskState}${state.selectedMarker === marker.id ? " selected" : ""}`;
        element.textContent = marker.type === "user" ? "U" : marker.type === "device" ? "D" : marker.type === "risk" ? "!" : "×";
        element.title = marker.title ?? marker.id;
        element.setAttribute("aria-label", marker.title ?? marker.id);
        element.addEventListener("click", () => postToApp("marker_press", { markerId: marker.id, markerType: marker.type }));
        const overlay = new api.maps.CustomOverlay({ position: new api.maps.LatLng(marker.latitude, marker.longitude), content: element, xAnchor: 0.5, yAnchor: 0.5, zIndex: state.selectedMarker === marker.id ? 20 : 10, clickable: true });
        overlay.setMap(instance); drawables.current.push(overlay);
      });
    };
    const receive = (event: MessageEvent) => {
      const state = parseMapStateMessage(event.data);
      if (!state) { postToApp("map_error", { code: "INVALID_MESSAGE", message: "HAEON_MAP_STATE schema validation failed" }); return; }
      renderState(state);
    };
    window.addEventListener("message", receive);
    document.addEventListener("message", receive as EventListener);
    void loadSdk(kakaoMapKey).then((api) => {
      if (!active || !container.current) return;
      kakao.current = api;
      const instance = new api.maps.Map(container.current, { center: new api.maps.LatLng(33.4996, 126.5312), level: 7 });
      map.current = instance;
      api.maps.event.addListener(instance, "idle", () => {
        const center = instance.getCenter();
        postToApp("camera_changed", { center: { latitude: center.getLat(), longitude: center.getLng() }, zoom: instance.getLevel() });
      });
      if (pending.current) { renderState(pending.current); pending.current = null; }
      setStatus("ready");
      postToApp("ready", { sdk: "kakao-maps", capabilities: ["markers", "riskZones", "camera"] });
    }).catch((cause: unknown) => {
      if (!active) return;
      const code = cause instanceof Error ? cause.message : "KAKAO_MAP_INIT_FAILED";
      setStatus("error"); setError(code);
      postToApp("map_error", { code, message: "Kakao Maps initialization failed" });
    });
    return () => { active = false; clear(); window.removeEventListener("message", receive); document.removeEventListener("message", receive as EventListener); };
  }, [kakaoMapKey]);

  return <main className={styles.root} data-map-status={status}>
    <div ref={container} className={styles.map} aria-label="HAEON Kakao map" />
    {status !== "ready" && <div className={`${styles.status} ${status === "error" ? styles.error : ""}`} role="status">
      {status === "loading" ? "Kakao Maps를 불러오는 중입니다." : `지도를 초기화하지 못했습니다. (${error})`}
    </div>}
  </main>;
}
