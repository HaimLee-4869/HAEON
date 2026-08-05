import type { KakaoNamespace } from "@/types/kakao-maps";

let sdkPromise: Promise<KakaoNamespace> | null = null;

export class MissingKakaoMapKeyError extends Error {}

export function loadKakaoMapsSdk(): Promise<KakaoNamespace> {
  if (typeof window === "undefined") return Promise.reject(new Error("Kakao Maps SDK는 브라우저에서만 사용할 수 있습니다."));
  if (window.kakao?.maps) return Promise.resolve(window.kakao);
  if (sdkPromise) return sdkPromise;

  const appKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
  if (!appKey) return Promise.reject(new MissingKakaoMapKeyError("Kakao Maps API 키가 설정되지 않았습니다."));

  const loadingPromise = new Promise<KakaoNamespace>((resolve, reject) => {
    const failLoading = (script: HTMLScriptElement, message: string) => {
      script.remove();
      reject(new Error(message));
    };
    const finishLoading = (script: HTMLScriptElement) => {
      if (!window.kakao?.maps) {
        failLoading(script, "Kakao Maps SDK를 초기화할 수 없습니다.");
        return;
      }
      window.kakao.maps.load(() => resolve(window.kakao as KakaoNamespace));
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-kakao-maps-sdk="true"]');

    if (existing) {
      if (window.kakao?.maps) finishLoading(existing);
      else {
        existing.addEventListener("load", () => finishLoading(existing), { once: true });
        existing.addEventListener("error", () => failLoading(existing, "Kakao Maps SDK 로드에 실패했습니다."), { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.dataset.kakaoMapsSdk = "true";
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;
    script.addEventListener("load", () => finishLoading(script), { once: true });
    script.addEventListener("error", () => failLoading(script, "Kakao Maps SDK 로드에 실패했습니다."), { once: true });
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    sdkPromise = null;
    throw error;
  });

  sdkPromise = loadingPromise;
  return loadingPromise;
}
