"use client";

import { useEffect, useRef, useState } from "react";
import { MapPinned } from "lucide-react";
import { loadKakaoMapsSdk, MissingKakaoMapKeyError } from "@/lib/kakao-maps-loader";
import type { KakaoMapInstance, KakaoMapsApi } from "@/types/kakao-maps";

const JEJU_CENTER = { latitude: 33.3617, longitude: 126.5292 };

type KakaoMapProps = {
  mode: "monitoring" | "risk";
  onReady: (map: KakaoMapInstance, api: KakaoMapsApi) => void;
  onMapClick?: () => void;
};

export function KakaoMap({ mode, onReady, onMapClick }: KakaoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(onReady);
  const clickRef = useRef(onMapClick);
  const [status, setStatus] = useState<"loading" | "ready" | "missing-key" | "error">("loading");

  useEffect(() => { readyRef.current = onReady; }, [onReady]);
  useEffect(() => { clickRef.current = onMapClick; }, [onMapClick]);

  useEffect(() => {
    const container = containerRef.current;
    let active = true;
    let map: KakaoMapInstance | null = null;
    let api: KakaoMapsApi | null = null;
    const handleClick = () => clickRef.current?.();

    loadKakaoMapsSdk().then((kakao) => {
      if (!active || !container) return;
      api = kakao.maps;
      map = new api.Map(container, { center: new api.LatLng(JEJU_CENTER.latitude, JEJU_CENTER.longitude), level: mode === "risk" ? 10 : 9 });
      api.event.addListener(map, "click", handleClick);
      setStatus("ready");
      readyRef.current(map, api);
    }).catch((error: unknown) => {
      if (!active) return;
      setStatus(error instanceof MissingKakaoMapKeyError ? "missing-key" : "error");
    });

    return () => {
      active = false;
      if (map && api) api.event.removeListener(map, "click", handleClick);
      if (container) container.replaceChildren();
    };
  }, [mode]);

  return (
    <div className="kakao-map-root">
      <div className="kakao-map-surface" ref={containerRef} aria-label={mode === "risk" ? "제주 해양 위험 지도" : "제주 사용자 모니터링 지도"} />
      {status !== "ready" && (
        <div className={`map-sdk-state ${status}`} role="status">
          <MapPinned aria-hidden="true" />
          {status === "loading" && <><strong>지도를 불러오는 중입니다</strong><span>잠시만 기다려 주세요.</span></>}
          {status === "missing-key" && <><strong>지도 API 키가 필요합니다</strong><span>NEXT_PUBLIC_KAKAO_MAP_KEY를 설정해 주세요.</span></>}
          {status === "error" && <><strong>지도를 불러오지 못했습니다</strong><span>API 키와 네트워크 상태를 확인해 주세요.</span></>}
        </div>
      )}
    </div>
  );
}
