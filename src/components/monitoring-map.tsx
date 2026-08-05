import Link from "next/link";
import { CircleAlert, Minus, Plus, Search, UserRound } from "lucide-react";

const markers = [
  { tone: "safe", left: "26%", top: "33%", label: "안전 사용자" },
  { tone: "safe", left: "20%", top: "57%", label: "안전 사용자" },
  { tone: "caution", left: "65%", top: "60%", label: "주의 사용자" },
  { tone: "caution", left: "74%", top: "30%", label: "주의 사용자" },
  { tone: "danger", left: "79%", top: "47%", label: "위험 사용자" },
  { tone: "focus", left: "35%", top: "44%", label: "선택 사용자" },
];

export function MonitoringMap() {
  return (
    <section className="panel map-panel">
      <div className="panel-header">
        <h2>실시간 위치 모니터링 <span className="live-badge">● Live</span></h2>
        <Link href="/risk">AI 위험 예측 보기 →</Link>
      </div>
      <div className="map-canvas">
        <div className="map-controls">
          <button type="button" aria-label="검색"><Search /></button>
          <button type="button" aria-label="확대"><Plus /></button>
          <button type="button" aria-label="축소"><Minus /></button>
        </div>

        <svg className="jeju-map" viewBox="0 0 900 520" aria-label="제주도 지도 목업">
          <path d="M82 251C120 160 213 93 324 72C445 49 591 69 708 125C790 164 844 229 823 291C803 351 724 401 624 431C510 465 362 475 239 438C133 406 47 339 82 251Z" />
          <path className="map-road" d="M130 255C220 190 309 155 423 147C557 137 675 174 783 245" />
          <path className="map-road" d="M175 360C286 317 374 306 470 318C574 330 670 360 747 377" />
          <path className="map-road" d="M266 97C309 169 342 239 367 432" />
          <path className="map-road" d="M610 98C569 173 544 254 529 434" />
          <path className="map-ridge" d="M345 267C394 215 482 198 542 251C588 292 552 351 474 360C392 369 322 326 345 267Z" />
        </svg>

        {markers.map((marker, index) => (
          <button
            type="button"
            className={`map-marker ${marker.tone}`}
            style={{ left: marker.left, top: marker.top }}
            aria-label={marker.label}
            key={`${marker.left}-${marker.top}`}
          >
            {index === 4 ? <CircleAlert /> : <UserRound />}
          </button>
        ))}

        <article className="selected-user-card">
          <h3>사용자 ID : AMA-0321 <span>위험 주의</span></h3>
          <dl>
            <dt>위치</dt><dd>제주 서귀포시 표선면</dd>
            <dt>활동</dt><dd>해업 활동 중</dd>
            <dt>속도</dt><dd>1.2 km/h</dd>
            <dt>업데이트</dt><dd>1분 전</dd>
          </dl>
          <button type="button">상세 정보 보기</button>
        </article>

        <div className="map-legend" aria-label="위험도 범례">
          <span><i className="safe" />안전</span>
          <span><i className="caution" />주의</span>
          <span><i className="warning" />경고</span>
          <span><i className="danger" />위험</span>
          <span><i className="offline" />통신 없음</span>
        </div>
      </div>
    </section>
  );
}
