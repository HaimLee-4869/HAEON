"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleAlert, Minus, Plus, Search, UserRound, WifiOff } from "lucide-react";
import { DEFAULT_ZOOM_LEVEL, MAX_ZOOM_LEVEL, MIN_ZOOM_LEVEL, monitoringUsers } from "@/data/monitoring-data";
import type { MonitoringUser } from "@/types/monitoring";

function getPopupPosition(user: MonitoringUser) {
  const horizontalOffset = user.position.left > 62 ? -30 : 4;
  const verticalOffset = user.position.top > 56 ? -38 : -8;
  return {
    left: `clamp(14px, ${user.position.left + horizontalOffset}%, calc(100% - 262px))`,
    top: `clamp(14px, ${user.position.top + verticalOffset}%, calc(100% - 232px))`,
  };
}

export function MonitoringMap() {
  const [selectedId, setSelectedId] = useState("AMA-0321");
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM_LEVEL);
  const selectedUser = useMemo(() => monitoringUsers.find((user) => user.id === selectedId) ?? monitoringUsers[0], [selectedId]);
  const scale = 1 + (zoomLevel - MIN_ZOOM_LEVEL) * 0.12;

  return (
    <section className="panel map-panel">
      <div className="panel-header">
        <h2>실시간 위치 모니터링 <span className="live-badge">● Live</span></h2>
        <Link href="/risk">AI 위험 예측 보기 →</Link>
      </div>
      <div className="map-canvas">
        <div className="map-controls">
          <button type="button" aria-label="사용자 검색 준비 중" disabled><Search /></button>
          <button type="button" aria-label="지도 확대" onClick={() => setZoomLevel((level) => Math.min(level + 1, MAX_ZOOM_LEVEL))} disabled={zoomLevel === MAX_ZOOM_LEVEL}><Plus /></button>
          <button type="button" aria-label="지도 축소" onClick={() => setZoomLevel((level) => Math.max(level - 1, MIN_ZOOM_LEVEL))} disabled={zoomLevel === MIN_ZOOM_LEVEL}><Minus /></button>
        </div>

        <div className="monitoring-map-layer" style={{ transform: `scale(${scale})` }}>
          <svg className="jeju-map" viewBox="0 0 900 520" aria-label="제주도 지도 목업">
            <path d="M82 251C120 160 213 93 324 72C445 49 591 69 708 125C790 164 844 229 823 291C803 351 724 401 624 431C510 465 362 475 239 438C133 406 47 339 82 251Z" />
            <path className="map-road" d="M130 255C220 190 309 155 423 147C557 137 675 174 783 245" />
            <path className="map-road" d="M175 360C286 317 374 306 470 318C574 330 670 360 747 377" />
            <path className="map-road" d="M266 97C309 169 342 239 367 432" />
            <path className="map-road" d="M610 98C569 173 544 254 529 434" />
            <path className="map-ridge" d="M345 267C394 215 482 198 542 251C588 292 552 351 474 360C392 369 322 326 345 267Z" />
          </svg>

          {monitoringUsers.map((user) => {
            const selected = user.id === selectedUser.id;
            return (
              <button
                type="button"
                className={`map-marker ${user.status}${selected ? " selected" : ""}`}
                style={{ left: `${user.position.left}%`, top: `${user.position.top}%` }}
                aria-label={`${user.id} ${user.type}, ${user.statusLabel}`}
                aria-pressed={selected}
                onClick={() => setSelectedId(user.id)}
                key={user.id}
              >
                {user.status === "danger" || user.status === "warning" ? <CircleAlert /> : user.status === "offline" ? <WifiOff /> : <UserRound />}
              </button>
            );
          })}
        </div>

        <article className={`selected-user-card status-${selectedUser.status}`} style={getPopupPosition(selectedUser)} aria-live="polite">
          <h3>사용자 ID : {selectedUser.name} <span>{selectedUser.statusLabel}</span></h3>
          <dl>
            <dt>위치</dt><dd>{selectedUser.location}</dd>
            <dt>활동</dt><dd>{selectedUser.activity}</dd>
            <dt>속도</dt><dd>{selectedUser.speed}</dd>
            <dt>업데이트</dt><dd>{selectedUser.updatedAt}</dd>
          </dl>
          <button type="button" disabled>상세 정보 보기</button>
        </article>

        <div className="map-legend" aria-label="위험도 범례">
          <span><i className="safe" />안전</span><span><i className="caution" />주의</span>
          <span><i className="warning" />경고</span><span><i className="danger" />위험</span>
          <span><i className="offline" />통신 없음</span>
        </div>
      </div>
    </section>
  );
}
