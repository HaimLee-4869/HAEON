export type KakaoLatLng = object;

export interface KakaoMapInstance {
  getCenter(): { getLat(): number; getLng(): number };
  getLevel(): number;
  setLevel(level: number, options?: { anchor?: KakaoLatLng; animate?: boolean }): void;
  setCenter(position: KakaoLatLng): void;
  panTo(position: KakaoLatLng): void;
}

export interface KakaoDrawable {
  setMap(map: KakaoMapInstance | null): void;
}

export interface KakaoCustomOverlayInstance extends KakaoDrawable {
  setPosition(position: KakaoLatLng): void;
  setZIndex(zIndex: number): void;
}

export interface KakaoMapsApi {
  load(callback: () => void): void;
  LatLng: new (latitude: number, longitude: number) => KakaoLatLng;
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level: number }) => KakaoMapInstance;
  CustomOverlay: new (options: { position: KakaoLatLng; content: HTMLElement; xAnchor?: number; yAnchor?: number; zIndex?: number; clickable?: boolean }) => KakaoCustomOverlayInstance;
  Polyline: new (options: { path: KakaoLatLng[]; strokeWeight: number; strokeColor: string; strokeOpacity: number; strokeStyle: string }) => KakaoDrawable;
  Circle: new (options: { center: KakaoLatLng; radius: number; strokeWeight: number; strokeColor: string; strokeOpacity: number; fillColor: string; fillOpacity: number }) => KakaoDrawable;
  event: {
    addListener(target: KakaoMapInstance, type: string, handler: () => void): void;
    removeListener(target: KakaoMapInstance, type: string, handler: () => void): void;
  };
}

export interface KakaoNamespace {
  maps: KakaoMapsApi;
}

declare global {
  interface Window {
    kakao?: KakaoNamespace;
  }
}
