import normalMovement from "../../../../fixtures/telemetry/normal-movement.json";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { describe, expect, it } from "vitest";
import { MockTelemetryDbAdapter } from "@/lib/telemetry/mock-telemetry-db-adapter";
import { TelemetryIngestionService } from "@/lib/telemetry/telemetry-ingestion-service";
import { createTelemetryPostHandler } from "@/lib/telemetry/telemetry-route-handler";
import { TelemetryStorageError } from "@/lib/telemetry/telemetry-storage-error";

const TOKEN = "integration-test-token";

function request(payload: unknown, token = TOKEN): Request {
  return new Request("http://localhost/api/telemetry", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

describe("POST /api/telemetry", () => {
  it("rejects missing server configuration and invalid credentials", async () => {
    const service = new TelemetryIngestionService(new MockTelemetryDbAdapter());
    const unconfigured = createTelemetryPostHandler(service, () => undefined);
    const configured = createTelemetryPostHandler(service, () => TOKEN);

    expect((await unconfigured(request(normalMovement[0]))).status).toBe(503);
    expect((await configured(request(normalMovement[0], "wrong"))).status).toBe(401);
  });

  it("returns 400 for malformed JSON and 422 for invalid telemetry", async () => {
    const handler = createTelemetryPostHandler(
      new TelemetryIngestionService(new MockTelemetryDbAdapter()),
      () => TOKEN,
    );
    const malformed = new Request("http://localhost/api/telemetry", {
      method: "POST",
      headers: { authorization: `Bearer ${TOKEN}` },
      body: "{",
    });

    expect((await handler(malformed)).status).toBe(400);
    expect((await handler(request({ deviceCode: "TW-1" }))).status).toBe(422);
  });

  it.each([
    ["UNKNOWN_DEVICE", 404],
    ["UNASSIGNED_DEVICE", 409],
    ["USER_MISMATCH", 409],
    ["STORAGE_UNAVAILABLE", 503],
  ] as const)("converts storage error %s without exposing its message", async (code, status) => {
    const service = new TelemetryIngestionService({
      persist: async () => { throw new TelemetryStorageError(code, "sensitive detail"); },
    });
    const response = await createTelemetryPostHandler(service, () => TOKEN)(request(normalMovement[0]));
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: code });
  });

  it("replays the simulator fixture through the Route Handler", async () => {
    const db = new MockTelemetryDbAdapter();
    const handler = createTelemetryPostHandler(
      new TelemetryIngestionService(db),
      () => TOKEN,
    );

    const responses: Response[] = [];
    for (const payload of normalMovement) responses.push(await handler(request(payload)));

    expect(responses.map(({ status }) => status)).toEqual([202, 202, 202]);
    expect(db.getAccepted("TAEWAK-0112")).toHaveLength(3);

    const duplicate = await handler(request(normalMovement[2]));
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toMatchObject({ status: "duplicate", sequenceNumber: 1002 });
  });

  it("accepts telemetry sent by the simulator CLI", async () => {
    const db = new MockTelemetryDbAdapter();
    const handler = createTelemetryPostHandler(
      new TelemetryIngestionService(db),
      () => TOKEN,
    );
    const server = createServer(async (incoming, outgoing) => {
      const chunks: Buffer[] = [];
      for await (const chunk of incoming) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const response = await handler(new Request("http://localhost/api/telemetry", {
        method: "POST",
        headers: incoming.headers as HeadersInit,
        body: Buffer.concat(chunks),
      }));
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(await response.text());
    });

    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("Expected TCP server address");

    try {
      const child = spawn(process.execPath, [
        "scripts/telemetry-simulator.mjs",
        "--scenario", "normal-movement",
        "--interval-ms", "0",
        "--sequence-start", "7000",
        "--endpoint", `http://127.0.0.1:${address.port}/api/telemetry`,
        "--token", TOKEN,
      ], {
        cwd: process.cwd(),
        env: { ...process.env, TELEMETRY_TEST_DEVICE_CODE: "ENV-DEVICE", TELEMETRY_TEST_USER_CODE: "ENV-USER" },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let stderr = "";
      child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });
      const [exitCode] = await once(child, "exit");

      expect(stderr).toBe("");
      expect(exitCode).toBe(0);
      const accepted = db.getAccepted("ENV-DEVICE");
      expect(accepted).toHaveLength(3);
      expect(accepted.map(({ telemetry }) => telemetry.userCode)).toEqual(["ENV-USER", "ENV-USER", "ENV-USER"]);
      expect(accepted.map(({ telemetry }) => telemetry.sequenceNumber)).toEqual([7000, 7001, 7002]);
    } finally {
      server.close();
      await once(server, "close");
    }
  });
});
