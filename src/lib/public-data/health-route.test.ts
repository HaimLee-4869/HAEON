import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
vi.mock("./health-service", () => ({ checkPublicDataHealth: vi.fn(async () => ({ healthy: true, checkedAt: "2026-08-15T00:00:00.000Z", services: Array.from({ length: 8 }, (_, index) => ({ service: String(index), status: "success", healthy: true })) })) }));
vi.mock("./route-handler", () => ({ fetchPublicData: vi.fn() }));

describe("public-data health route", () => {
  it("is available with eight service states in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { GET } = await import("../../app/api/public-data/health/route");
    const response = await GET(new NextRequest("http://localhost/api/public-data/health"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ healthy: true });
    expect(body.services).toHaveLength(8);
    vi.unstubAllEnvs();
  });
});
