import { describe, expect, it } from "vitest";
import { checkPublicDataHealth } from "./health-service";
import { PublicDataError, PublicDataNoDataError } from "./errors";
import { publicDataErrorResponse, publicDataSuccessResponse } from "./route-response";
import type { NormalizedPublicDataResponse, PublicDataService } from "./types";

function response(service: PublicDataService): NormalizedPublicDataResponse {
  return {
    service,
    items: [{ service, observedAt: "2026-08-07T10:00:00+09:00", forecastAt: null, location: { id: "station", name: "test", coordinate: null }, values: { currentSpeed: 12 }, raw: {} }],
    page: { number: 1, size: 1, totalCount: 1 }, meta: { resultCode: "00", resultMessage: "NORMAL_SERVICE", format: "json" },
  };
}

describe("tidal-current no-data contract", () => {
  it("returns HTTP 200 with an explicit no_data envelope", async () => {
    const result = publicDataErrorResponse("tidal-current", new PublicDataNoDataError("NODATA_ERROR", "03"));
    expect(result.status).toBe(200);
    await expect(result.json()).resolves.toMatchObject({ status: "no_data", data: null, service: "tidal-current", observedAt: null });
  });

  it("keeps a successful normalized response compatible and marks it success", async () => {
    const result = publicDataSuccessResponse("tidal-current", response("tidal-current"), 60);
    const body = await result.json();
    expect(result.status).toBe(200);
    expect(body).toMatchObject({ status: "success", service: "tidal-current", items: expect.any(Array), data: { service: "tidal-current" } });
  });

  it("does not convert an upstream failure to success", async () => {
    const result = publicDataErrorResponse("tidal-current", new PublicDataError("upstream failed", "UPSTREAM_ERROR", { status: 503 }));
    expect(result.status).toBe(502);
    await expect(result.json()).resolves.toMatchObject({ error: { code: "UPSTREAM_ERROR" } });
  });

  it("treats tidal-current no_data as healthy", async () => {
    const health = await checkPublicDataHealth(async (service) => {
      if (service === "tidal-current") throw new PublicDataNoDataError("NODATA_ERROR", "03");
      return response(service);
    });
    expect(health.healthy).toBe(true);
    expect(health.services.find(({ service }) => service === "tidal-current")).toMatchObject({ status: "no_data", healthy: true });
  });
});
