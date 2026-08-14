import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { publicDataOptions, withPublicDataCors } from "./cors";
import { PublicDataNoDataError } from "./errors";
import { publicDataErrorResponse } from "./route-response";
import { kakaoMapKeyError, parseMapStateMessage } from "../mobile-map-bridge-contract";

vi.mock("server-only", () => ({}));

describe("public-data CORS", () => {
  it("echoes an allowed origin on GET", async () => {
    const handler = withPublicDataCors(async () => Response.json({ status: "success" }));
    const response = await handler(new NextRequest("http://localhost/api/public-data/weather-alert", { headers: { Origin: "http://localhost:8081" } }));
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:8081");
    expect(response.headers.get("Vary")).toContain("Origin");
  });

  it("does not grant a disallowed origin", async () => {
    const handler = withPublicDataCors(async () => Response.json({ status: "success" }));
    const response = await handler(new NextRequest("http://localhost/api/public-data/weather-alert", { headers: { Origin: "https://evil.example" } }));
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("returns 204 for an allowed OPTIONS request", () => {
    const response = publicDataOptions(new NextRequest("http://localhost/api/public-data/health", { method: "OPTIONS", headers: { Origin: "http://localhost:19006" } }));
    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Methods")).toBe("GET, OPTIONS");
  });
});

describe("mobile public API contracts", () => {
  it("reports a safe explicit error when the Kakao key is missing", () => {
    expect(kakaoMapKeyError("  ")).toBe("KAKAO_MAP_KEY_MISSING");
  });

  it("represents an empty weather alert as HTTP 200 no_data", async () => {
    const response = publicDataErrorResponse("weather-alert", new PublicDataNoDataError());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "no_data", data: [], service: "weather-alert" });
  });

  it("validates a versioned HAEON_MAP_STATE message", () => {
    const parsed = parseMapStateMessage(JSON.stringify({ version: 1, type: "HAEON_MAP_STATE", payload: {
      center: { latitude: 33.5, longitude: 126.5 }, zoom: 7,
      markers: [{ id: "user-1", latitude: 33.5, longitude: 126.5, type: "user", riskState: "safe" }],
      riskZones: [{ id: "zone-1", latitude: 33.51, longitude: 126.51, radius: 200, riskState: "danger" }],
      selectedMarker: "user-1", layers: { markers: true, riskZones: true },
    } }));
    expect(parsed?.markers[0].id).toBe("user-1");
    expect(parseMapStateMessage({ version: 1, type: "HAEON_MAP_STATE", payload: { center: { latitude: 999, longitude: 0 } } })).toBeNull();
  });
});
