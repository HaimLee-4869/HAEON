"use client";

import { Anchor, CircleAlert, Ship, UserRound } from "lucide-react";
import { levelFilters, regionFilters, riskMarkers, riskUpdateTime, targetFilters } from "@/data/risk-data";
import type { RiskLevel, RiskRegion, RiskTarget } from "@/types/risk";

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
};

export function RiskMapPanel({ targetFilter, regionFilter, levelFilter, selectedMarkerId, onTargetChange, onRegionChange, onLevelChange }: RiskMapPanelProps) {
  const visibleMarkers = riskMarkers.filter((marker) =>
    (targetFilter === "전체" || marker.target === targetFilter) &&
    (regionFilter === "전체 지역" || marker.region === regionFilter) &&
    (levelFilter === "전체 위험도" || marker.level === levelFilter),
  );

  return (
    <section className="panel risk-map-panel">
      <div className="panel-header"><h2>실시간 해양 위험 지도 <span className="live-badge">● Live</span></h2></div>
      <div className="risk-filter-row">
        <div className="segmented-filter" aria-label="대상 필터">
          {targetFilters.map((option) => <button className={option === targetFilter ? "active" : undefined} type="button" aria-pressed={option === targetFilter} onClick={() => onTargetChange(option)} key={option}>{option}</button>)}
        </div>
        <div className="select-filters">
          <select aria-label="지역 필터" value={regionFilter} onChange={(event) => onRegionChange(event.target.value as RegionFilter)}>{regionFilters.map((option) => <option key={option}>{option}</option>)}</select>
          <select aria-label="위험도 필터" value={levelFilter} onChange={(event) => onLevelChange(event.target.value as LevelFilter)}>{levelFilters.map((option) => <option key={option}>{option}</option>)}</select>
        </div>
      </div>

      <div className="risk-map-canvas">
        <svg className="jeju-map" viewBox="0 0 900 520" aria-label="제주도 해양 위험 지도 목업">
          <path d="M82 251C120 160 213 93 324 72C445 49 591 69 708 125C790 164 844 229 823 291C803 351 724 401 624 431C510 465 362 475 239 438C133 406 47 339 82 251Z" />
          <path className="map-road" d="M130 255C220 190 309 155 423 147C557 137 675 174 783 245" />
          <path className="map-road" d="M175 360C286 317 374 306 470 318C574 330 670 360 747 377" />
          <path className="map-ridge" d="M345 267C394 215 482 198 542 251C588 292 552 351 474 360C392 369 322 326 345 267Z" />
        </svg>
        <svg className="coast-risk-lines" viewBox="0 0 900 520" preserveAspectRatio="none" aria-hidden="true">
          <path className="safe" d="M96 238C123 167 218 103 325 82" /><path className="caution" d="M325 82C453 59 598 82 704 131" />
          <path className="warning" d="M704 131C766 158 810 195 821 238" /><path className="danger" d="M821 238C839 306 777 368 704 403C616 447 499 462 392 457" />
          <path className="safe" d="M392 457C258 452 130 405 92 315" />
        </svg>

        {visibleMarkers.map((marker) => {
          const selected = marker.id === selectedMarkerId;
          return (
            <span role="img" className={`risk-user-marker ${marker.status}${selected ? " focused" : ""}`} style={{ left: `${marker.position.left}%`, top: `${marker.position.top}%` }} aria-label={`${marker.target}, ${marker.region}, ${marker.level}${selected ? ", 선택된 알림 대상" : ""}`} key={marker.id}>
              {marker.warning ? <CircleAlert /> : marker.target === "어선" ? <Ship /> : <UserRound />}
            </span>
          );
        })}
        <span className="buoy-marker buoy-one"><Anchor /></span><span className="buoy-marker buoy-two"><Anchor /></span><span className="buoy-marker buoy-three"><Anchor /></span>
        {visibleMarkers.length === 0 && <div className="empty-map-result" role="status">조건에 맞는 대상 없음</div>}

        <div className="risk-map-legend"><strong>위험도 범례</strong><span><i className="safe" />안전</span><span><i className="caution" />주의</span><span><i className="warning" />경고</span><span><i className="danger" />위험</span><span><i className="offline" />통신 없음</span></div>
        <time className="map-update-time">{riskUpdateTime}</time>
      </div>
    </section>
  );
}
