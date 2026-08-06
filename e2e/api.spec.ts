import { expect, test } from "@playwright/test";
import validTelemetry from "../fixtures/telemetry/normal-movement.json";

test("public data health endpoint reports every integration", async ({ request }) => {
  test.setTimeout(240_000);
  const response = await request.get("/api/public-data/health");
  expect([200, 503]).toContain(response.status());
  const body = await response.json();
  expect(body).toEqual(expect.objectContaining({ healthy: expect.any(Boolean), services: expect.any(Array) }));
  expect(body.services).toHaveLength(8);
});

test("telemetry rejects unauthenticated and invalid requests without leaking secrets", async ({ request }) => {
  const token = process.env.TELEMETRY_INGEST_TOKEN;
  test.skip(!token, "TELEMETRY_INGEST_TOKEN is required for telemetry E2E tests");
  const telemetry = validTelemetry[0];

  const unauthorized = await request.post("/api/telemetry", { data: telemetry });
  expect(unauthorized.status()).toBe(401);

  const invalid = await request.post("/api/telemetry", {
    headers: { Authorization: `Bearer ${token}` },
    data: { deviceCode: "invalid" },
  });
  expect(invalid.status()).toBe(422);

  const accepted = await request.post("/api/telemetry", {
    headers: { Authorization: `Bearer ${token}` },
    data: telemetry,
  });
  // The fixed fixture is intentionally idempotent against a persistent test DB.
  expect([200, 202, 409]).toContain(accepted.status());

  for (const response of [unauthorized, invalid, accepted]) {
    const text = await response.text();
    expect(text).not.toContain(token!);
    if (process.env.SUPABASE_SECRET_KEY) expect(text).not.toContain(process.env.SUPABASE_SECRET_KEY);
  }
});
