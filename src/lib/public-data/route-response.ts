import { NextResponse } from "next/server";
import { isPublicDataError, type PublicDataErrorCode } from "./errors";
import type { NormalizedPublicDataResponse, PublicDataService } from "./types";

const statusByCode: Record<PublicDataErrorCode, number> = {
  CONFIGURATION: 503, TIMEOUT: 504, NETWORK: 502, HTTP: 502, AUTHENTICATION: 502, UPSTREAM_ERROR: 502, NO_DATA: 404, PARSE: 502,
};

export function publicDataSuccessResponse(service: PublicDataService, data: NormalizedPublicDataResponse, maxAge: number) {
  return NextResponse.json(service === "tidal-current" ? { ...data, status: "success", data } : data, {
    headers: { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}` },
  });
}

export function publicDataErrorResponse(service: PublicDataService, error: unknown) {
  const code = isPublicDataError(error) ? error.code : "UPSTREAM_ERROR";
  if (code === "NO_DATA" && (service === "tidal-current" || service === "weather-alert")) {
    return NextResponse.json({
      status: "no_data",
      data: service === "weather-alert" ? [] : null,
      message: "현재 조회 가능한 데이터가 없습니다.",
      source: "public_data",
      service,
      observedAt: null,
    }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(
    { error: { code, message: code === "NO_DATA" ? "현재 조회 가능한 데이터가 없습니다." : "공공데이터를 조회하지 못했습니다." } },
    { status: statusByCode[code], headers: { "Cache-Control": "no-store" } },
  );
}
