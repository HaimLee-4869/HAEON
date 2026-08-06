import assert from "node:assert/strict";
import { describe, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("public data HTTP boundary", () => {
  it("sends the credential upstream without exposing it in returned data", async () => {
    const { PublicDataHttpClient } = await import("./http-client");
    const secret = "test-secret-that-must-not-leak";
    let requestedUrl = "";
    const fetchImpl: typeof fetch = async (input) => {
      requestedUrl = String(input);
      return new Response('{"response":{"header":{"resultCode":"00"}}}', { status: 200 });
    };
    const client = new PublicDataHttpClient({ timeoutMs: 100, retries: 0, retryDelayMs: 1, fetchImpl });
    const body = await client.get("https://example.test/data", { ServiceKey: secret, pageNo: 1 });
    assert.match(requestedUrl, /ServiceKey=test-secret-that-must-not-leak/);
    assert.doesNotMatch(body, new RegExp(secret));
  });

  it("does not include the credential in HTTP errors", async () => {
    const { PublicDataHttpClient } = await import("./http-client");
    const secret = "test-secret-that-must-not-leak";
    const fetchImpl: typeof fetch = async () => new Response("denied", { status: 401 });
    const client = new PublicDataHttpClient({ timeoutMs: 100, retries: 0, retryDelayMs: 1, fetchImpl });
    await assert.rejects(
      client.get("https://example.test/data", { ServiceKey: secret }),
      (error: unknown) => error instanceof Error && !error.message.includes(secret),
    );
  });
});
