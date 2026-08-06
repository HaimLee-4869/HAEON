"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Search } from "lucide-react";
import { KakaoMap } from "@/components/kakao-map";
import { createMapIcon, type MapIconName } from "@/lib/kakao-overlay-dom";
import type { KakaoCustomOverlayInstance, KakaoMapInstance, KakaoMapsApi } from "@/types/kakao-maps";
import type { MonitoringUser } from "@/types/monitoring";

const MIN_MAP_LEVEL = 6;
const MAX_MAP_LEVEL = 12;
type PresentationScenario = "all" | "normal" | "danger_zone" | "emergency";

function scenarioFor(user: MonitoringUser): Exclude<PresentationScenario, "all"> {
  if (user.status === "danger" || /EMERGENCY|긴급/i.test(user.activity)) return "emergency";
  if (/DANGER_ZONE|위험구역/i.test(user.activity) || user.status === "warning") return "danger_zone";
  return "normal";
}

function sourceLabel(user: MonitoringUser): string {
  if (user.dataSource === "simulation_telemetry") return "실증 시나리오";
  if (user.dataSource === "field_device") return "현장 장치";
  return "사전 구성 시나리오";
}

function getUserMarkerIcon(user: MonitoringUser): MapIconName {
  if (user.status === "danger" || user.status === "warning") return "alert";
  if (user.status === "offline") return "wifiOff";
  return "user";
}

function createUserPopup(user: MonitoringUser) {
  const card = document.createElement("article");
  card.className = `selected-user-card kakao-user-popup status-${user.status}`;
  const heading = document.createElement("h3");
  heading.append(`해녀 사용자 : ${user.name} `);
  const badge = document.createElement("span");
  badge.textContent = user.statusLabel;
  heading.appendChild(badge);
  card.appendChild(heading);
  const list = document.createElement("dl");
  [["배정 장치", user.deviceId ?? "미배정"], ["수집 방식", sourceLabel(user)], ["시연 시나리오", scenarioFor(user) === "emergency" ? "긴급 대응" : scenarioFor(user) === "danger_zone" ? "위험구역 접근" : "정상 작업"], ["마지막 통신", user.lastCommunicatedAt ? new Date(user.lastCommunicatedAt).toLocaleString("ko-KR") : "통신 기록 없음"], ["배터리", user.batteryLevel === null || user.batteryLevel === undefined ? "데이터 없음" : `${user.batteryLevel}%`], ["활동 상태", user.activity], ["좌표", `${user.latitude.toFixed(5)}, ${user.longitude.toFixed(5)}`]].forEach(([term, description]) => {
    const dt = document.createElement("dt"); dt.textContent = term;
    const dd = document.createElement("dd"); dd.textContent = description;
    list.append(dt, dd);
  });
  card.appendChild(list);
  const button = document.createElement("button");
  button.type = "button"; button.disabled = true; button.textContent = "상세 정보 보기";
  card.appendChild(button);
  return card;
}

export function MonitoringMap({ users }: { users: readonly MonitoringUser[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(users[0]?.id ?? null);
  const [mapContext, setMapContext] = useState<{ map: KakaoMapInstance; api: KakaoMapsApi } | null>(null);
  const [mapLevel, setMapLevel] = useState(9);
  const [scenario, setScenario] = useState<PresentationScenario>("all");
  const visibleUsers = useMemo(() => scenario === "all" ? users : users.filter((user) => scenarioFor(user) === scenario), [scenario, users]);
  const markers = useRef<Array<{ userId: string; content: HTMLButtonElement; overlay: KakaoCustomOverlayInstance; handleClick: () => void }>>([]);
  const popupOverlay = useRef<KakaoCustomOverlayInstance | null>(null);

  const handleReady = useCallback((map: KakaoMapInstance, api: KakaoMapsApi) => {
    setMapContext({ map, api });
    setMapLevel(map.getLevel());
  }, []);

  useEffect(() => {
    if (!mapContext) return;
    const createdMarkers = visibleUsers.map((user) => {
      const content = document.createElement("button");
      content.type = "button";
      content.className = `kakao-user-marker ${user.status}`;
      content.setAttribute("aria-label", `${user.id} ${user.type}, ${user.statusLabel}`);
      content.dataset.userId = user.id;
      content.appendChild(createMapIcon(getUserMarkerIcon(user)));
      const handleClick = () => setSelectedId(user.id);
      content.addEventListener("click", handleClick);
      const overlay = new mapContext.api.CustomOverlay({ position: new mapContext.api.LatLng(user.latitude, user.longitude), content, xAnchor: .5, yAnchor: .5, zIndex: 5, clickable: true });
      overlay.setMap(mapContext.map);
      return { userId: user.id, content, overlay, handleClick };
    });
    markers.current = createdMarkers;

    return () => {
      createdMarkers.forEach(({ content, overlay, handleClick }) => {
        overlay.setMap(null);
        content.removeEventListener("click", handleClick);
      });
      if (markers.current === createdMarkers) markers.current = [];
    };
  }, [mapContext, visibleUsers]);

  useEffect(() => {
    markers.current.forEach(({ userId, content, overlay }) => {
      const selected = userId === selectedId;
      content.classList.toggle("selected", selected);
      content.setAttribute("aria-pressed", String(selected));
      overlay.setZIndex(selected ? 8 : 5);
    });
  }, [selectedId]);

  useEffect(() => {
    popupOverlay.current?.setMap(null);
    popupOverlay.current = null;
    if (!mapContext || !selectedId) return;
    const user = visibleUsers.find((item) => item.id === selectedId);
    if (!user) return;
    const overlay = new mapContext.api.CustomOverlay({ position: new mapContext.api.LatLng(user.latitude, user.longitude), content: createUserPopup(user), xAnchor: .5, yAnchor: 1.18, zIndex: 10, clickable: true });
    overlay.setMap(mapContext.map);
    popupOverlay.current = overlay;
    return () => overlay.setMap(null);
  }, [mapContext, selectedId, visibleUsers]);

  const changeLevel = (nextLevel: number) => {
    if (!mapContext) return;
    mapContext.map.setLevel(nextLevel, { animate: true });
    setMapLevel(nextLevel);
  };

  return (
    <section className="panel map-panel">
      <div className="panel-header"><h2>실시간 위치 모니터링 <span className="live-badge">● Live</span> <span className="prototype-badge" title="실제 장치와 동일한 텔레메트리 규격으로 관제 기능을 검증하고 있습니다.">프로토타입 실증 모드</span></h2><Link href="/risk">위험도 분석 보기 →</Link></div>
      <div className="scenario-filter" aria-label="발표용 시나리오 필터">
        {([['all', '전체'], ['normal', '정상 작업'], ['danger_zone', '위험구역 접근'], ['emergency', '긴급 대응']] as const).map(([value, label]) => <button type="button" className={scenario === value ? "active" : undefined} aria-pressed={scenario === value} onClick={() => setScenario(value)} key={value}>{label}</button>)}
      </div>
      <div className="map-canvas kakao-map-canvas">
        <KakaoMap mode="monitoring" onReady={handleReady} onMapClick={() => setSelectedId(null)} />
        <div className="map-controls">
          <button type="button" aria-label="사용자 검색 준비 중" disabled><Search /></button>
          <button type="button" aria-label="지도 확대" onClick={() => changeLevel(Math.max(mapLevel - 1, MIN_MAP_LEVEL))} disabled={!mapContext || mapLevel <= MIN_MAP_LEVEL}><Plus /></button>
          <button type="button" aria-label="지도 축소" onClick={() => changeLevel(Math.min(mapLevel + 1, MAX_MAP_LEVEL))} disabled={!mapContext || mapLevel >= MAX_MAP_LEVEL}><Minus /></button>
        </div>
        <div className="map-legend" aria-label="지도 범례"><span><i className="safe" />해녀·스마트 태왁</span><span><i className="caution" />실증 시나리오</span><span><i className="danger" />위험구역</span><span><i className="offline" />통신 없음</span></div>
      </div>
    </section>
  );
}
