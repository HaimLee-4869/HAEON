"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KakaoMap } from "@/components/kakao-map";
import { buoyLocations, levelFilters, regionFilters, riskCoastSegments, targetFilters } from "@/data/risk-data";
import { createMapIcon, type MapIconName } from "@/lib/kakao-overlay-dom";
import type { KakaoCustomOverlayInstance, KakaoDrawable, KakaoMapInstance, KakaoMapsApi } from "@/types/kakao-maps";
import type { RiskLevel, RiskMarker, RiskRegion, RiskTarget } from "@/types/risk";

export type TargetFilter = "전체" | RiskTarget;
export type RegionFilter = "전체 지역" | RiskRegion;
export type LevelFilter = "전체 위험도" | RiskLevel;

type RiskMapPanelProps = {
  targetFilter: TargetFilter;
  regionFilter: RegionFilter;
  levelFilter: LevelFilter;
  selectedMarkerId?: string;
  onTargetChange: (value: TargetFilter) => void;
  onRegionChange: (value: RegionFilter) => void;
  onLevelChange: (value: LevelFilter) => void;
  markers: readonly RiskMarker[];
  updatedAtLabel: string;
};

function getRiskMarkerIcon(marker: RiskMarker): MapIconName {
  if (marker.warning) return "alert";
  if (marker.target === "어선") return "ship";
  return "user";
}

const coastColors: Record<RiskLevel, string> = { 안전: "#1ea66a", 주의: "#f3c622", 경고: "#f07d2f", 위험: "#e54242" };

export function RiskMapPanel({ targetFilter, regionFilter, levelFilter, selectedMarkerId, onTargetChange, onRegionChange, onLevelChange, markers, updatedAtLabel }: RiskMapPanelProps) {
  const [mapContext, setMapContext] = useState<{ map: KakaoMapInstance; api: KakaoMapsApi } | null>(null);
  const markerOverlays = useRef<Array<{ markerId: string; content: HTMLSpanElement; overlay: KakaoCustomOverlayInstance }>>([]);
  const visibleMarkers = useMemo(() => markers.filter((marker) =>
    (targetFilter === "전체" || marker.target === targetFilter) &&
    (regionFilter === "전체 지역" || marker.region === regionFilter) &&
    (levelFilter === "전체 위험도" || marker.level === levelFilter),
  ), [markers, targetFilter, regionFilter, levelFilter]);

  const handleReady = useCallback((map: KakaoMapInstance, api: KakaoMapsApi) => setMapContext({ map, api }), []);

  useEffect(() => {
    if (!mapContext) return;
    const staticOverlays: Array<KakaoCustomOverlayInstance | KakaoDrawable> = [];

    riskCoastSegments.forEach((segment) => {
      const line = new mapContext.api.Polyline({ path: segment.path.map((point) => new mapContext.api.LatLng(point.latitude, point.longitude)), strokeWeight: 7, strokeColor: coastColors[segment.level], strokeOpacity: .9, strokeStyle: "shortdash" });
      line.setMap(mapContext.map);
      staticOverlays.push(line);
    });

    buoyLocations.forEach((buoy) => {
      const content = document.createElement("span");
      content.className = "kakao-buoy-marker";
      content.setAttribute("role", "img");
      content.setAttribute("aria-label", "해양 관측 부표");
      content.appendChild(createMapIcon("anchor"));
      const overlay = new mapContext.api.CustomOverlay({ position: new mapContext.api.LatLng(buoy.latitude, buoy.longitude), content, xAnchor: .5, yAnchor: .5, zIndex: 4 });
      overlay.setMap(mapContext.map);
      staticOverlays.push(overlay);
    });

    return () => staticOverlays.forEach((overlay) => overlay.setMap(null));
  }, [mapContext]);

  useEffect(() => {
    if (!mapContext) return;
    const createdMarkers = visibleMarkers.map((marker) => {
      const content = document.createElement("span");
      content.className = `kakao-risk-marker ${marker.status}`;
      content.dataset.markerId = marker.id;
      content.setAttribute("role", "img");
      content.appendChild(createMapIcon(getRiskMarkerIcon(marker)));
      const overlay = new mapContext.api.CustomOverlay({ position: new mapContext.api.LatLng(marker.latitude, marker.longitude), content, xAnchor: .5, yAnchor: .5, zIndex: 6 });
      overlay.setMap(mapContext.map);
      return { markerId: marker.id, content, overlay };
    });
    markerOverlays.current = createdMarkers;

    return () => {
      createdMarkers.forEach(({ overlay }) => overlay.setMap(null));
      if (markerOverlays.current === createdMarkers) markerOverlays.current = [];
    };
  }, [mapContext, visibleMarkers]);

  useEffect(() => {
    markerOverlays.current.forEach(({ markerId, content, overlay }) => {
      const marker = markers.find((item) => item.id === markerId);
      const selected = markerId === selectedMarkerId;
      content.classList.toggle("focused", selected);
      if (marker) content.setAttribute("aria-label", `${marker.target}, ${marker.region}, ${marker.level}${selected ? ", 선택된 알림 대상" : ""}`);
      overlay.setZIndex(selected ? 9 : 6);
    });
  }, [markers, selectedMarkerId, visibleMarkers]);

  useEffect(() => {
    if (!mapContext || !selectedMarkerId) return;
    const marker = markers.find((item) => item.id === selectedMarkerId);
    if (!marker || !visibleMarkers.some((item) => item.id === selectedMarkerId)) return;
    const position = new mapContext.api.LatLng(marker.latitude, marker.longitude);
    const focus = new mapContext.api.Circle({ center: position, radius: 5500, strokeWeight: 3, strokeColor: "#e54242", strokeOpacity: .7, fillColor: "#e54242", fillOpacity: .12 });
    focus.setMap(mapContext.map);
    return () => focus.setMap(null);
  }, [mapContext, markers, selectedMarkerId, visibleMarkers]);

  useEffect(() => {
    if (!mapContext || !selectedMarkerId) return;
    const marker = markers.find((item) => item.id === selectedMarkerId);
    if (marker) mapContext.map.panTo(new mapContext.api.LatLng(marker.latitude, marker.longitude));
  }, [mapContext, markers, selectedMarkerId]);

  return (
    <section className="panel risk-map-panel">
      <div className="panel-header"><h2>실시간 해양 위험 지도 <span className="live-badge">● Live</span></h2></div>
      <div className="risk-filter-row">
        <div className="segmented-filter" aria-label="대상 필터">{targetFilters.map((option) => <button className={option === targetFilter ? "active" : undefined} type="button" aria-pressed={option === targetFilter} onClick={() => onTargetChange(option)} key={option}>{option}</button>)}</div>
        <div className="select-filters">
          <select aria-label="지역 필터" value={regionFilter} onChange={(event) => onRegionChange(event.target.value as RegionFilter)}>{regionFilters.map((option) => <option key={option}>{option}</option>)}</select>
          <select aria-label="위험도 필터" value={levelFilter} onChange={(event) => onLevelChange(event.target.value as LevelFilter)}>{levelFilters.map((option) => <option key={option}>{option}</option>)}</select>
        </div>
      </div>
      <div className="risk-map-canvas kakao-map-canvas">
        <KakaoMap mode="risk" onReady={handleReady} />
        {visibleMarkers.length === 0 && <div className="empty-map-result" role="status">조건에 맞는 대상 없음</div>}
        <div className="risk-map-legend"><strong>위험도 범례</strong><span><i className="safe" />안전</span><span><i className="caution" />주의</span><span><i className="warning" />경고</span><span><i className="danger" />위험</span><span><i className="offline" />통신 없음</span></div>
        <time className="map-update-time">{updatedAtLabel}</time>
      </div>
    </section>
  );
}
