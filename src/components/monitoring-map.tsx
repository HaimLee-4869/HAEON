"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Search } from "lucide-react";
import { KakaoMap } from "@/components/kakao-map";
import { monitoringUsers } from "@/data/monitoring-data";
import { createMapIcon, type MapIconName } from "@/lib/kakao-overlay-dom";
import type { KakaoCustomOverlayInstance, KakaoMapInstance, KakaoMapsApi } from "@/types/kakao-maps";
import type { MonitoringUser } from "@/types/monitoring";

const MIN_MAP_LEVEL = 6;
const MAX_MAP_LEVEL = 12;

function getUserMarkerIcon(user: MonitoringUser): MapIconName {
  if (user.status === "danger" || user.status === "warning") return "alert";
  if (user.status === "offline") return "wifiOff";
  return "user";
}

function createUserPopup(user: MonitoringUser) {
  const card = document.createElement("article");
  card.className = `selected-user-card kakao-user-popup status-${user.status}`;
  const heading = document.createElement("h3");
  heading.append(`사용자 ID : ${user.name} `);
  const badge = document.createElement("span");
  badge.textContent = user.statusLabel;
  heading.appendChild(badge);
  card.appendChild(heading);
  const list = document.createElement("dl");
  [["위치", user.location], ["활동", user.activity], ["속도", user.speed], ["업데이트", user.updatedAt]].forEach(([term, description]) => {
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

export function MonitoringMap() {
  const [selectedId, setSelectedId] = useState<string | null>("AMA-0321");
  const [mapContext, setMapContext] = useState<{ map: KakaoMapInstance; api: KakaoMapsApi } | null>(null);
  const [mapLevel, setMapLevel] = useState(9);
  const markers = useRef<Array<{ userId: string; content: HTMLButtonElement; overlay: KakaoCustomOverlayInstance; handleClick: () => void }>>([]);
  const popupOverlay = useRef<KakaoCustomOverlayInstance | null>(null);

  const handleReady = useCallback((map: KakaoMapInstance, api: KakaoMapsApi) => {
    setMapContext({ map, api });
    setMapLevel(map.getLevel());
  }, []);

  useEffect(() => {
    if (!mapContext) return;
    const createdMarkers = monitoringUsers.map((user) => {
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
  }, [mapContext]);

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
    const user = monitoringUsers.find((item) => item.id === selectedId);
    if (!user) return;
    const overlay = new mapContext.api.CustomOverlay({ position: new mapContext.api.LatLng(user.latitude, user.longitude), content: createUserPopup(user), xAnchor: .5, yAnchor: 1.18, zIndex: 10, clickable: true });
    overlay.setMap(mapContext.map);
    popupOverlay.current = overlay;
    return () => overlay.setMap(null);
  }, [mapContext, selectedId]);

  const changeLevel = (nextLevel: number) => {
    if (!mapContext) return;
    mapContext.map.setLevel(nextLevel, { animate: true });
    setMapLevel(nextLevel);
  };

  return (
    <section className="panel map-panel">
      <div className="panel-header"><h2>실시간 위치 모니터링 <span className="live-badge">● Live</span></h2><Link href="/risk">AI 위험 예측 보기 →</Link></div>
      <div className="map-canvas kakao-map-canvas">
        <KakaoMap mode="monitoring" onReady={handleReady} onMapClick={() => setSelectedId(null)} />
        <div className="map-controls">
          <button type="button" aria-label="사용자 검색 준비 중" disabled><Search /></button>
          <button type="button" aria-label="지도 확대" onClick={() => changeLevel(Math.max(mapLevel - 1, MIN_MAP_LEVEL))} disabled={!mapContext || mapLevel <= MIN_MAP_LEVEL}><Plus /></button>
          <button type="button" aria-label="지도 축소" onClick={() => changeLevel(Math.min(mapLevel + 1, MAX_MAP_LEVEL))} disabled={!mapContext || mapLevel >= MAX_MAP_LEVEL}><Minus /></button>
        </div>
        <div className="map-legend" aria-label="위험도 범례"><span><i className="safe" />안전</span><span><i className="caution" />주의</span><span><i className="warning" />경고</span><span><i className="danger" />위험</span><span><i className="offline" />통신 없음</span></div>
      </div>
    </section>
  );
}
