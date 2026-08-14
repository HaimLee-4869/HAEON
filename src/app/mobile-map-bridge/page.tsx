import { MobileMapBridge } from "./mobile-map-bridge";

export const metadata = { title: "HAEON Map Bridge" };

export default function MobileMapBridgePage() {
  return <MobileMapBridge kakaoMapKey={process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? ""} />;
}
