import { timingSafeEqual } from "node:crypto";
import type { TelemetryIngestionService } from "./telemetry-ingestion-service";
import { TelemetryStorageError } from "./telemetry-storage-error";

function tokenMatches(received: string | null, expected: string): boolean {
  if (!received?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(received.slice("Bearer ".length), "utf8");
  const configured = Buffer.from(expected, "utf8");
  return supplied.length === configured.length && timingSafeEqual(supplied, configured);
}

export function createTelemetryPostHandler(
  service: TelemetryIngestionService,
  getToken: () => string | undefined = () => process.env.TELEMETRY_INGEST_TOKEN,
) {
  return async function POST(request: Request): Promise<Response> {
    const expectedToken = getToken();
    if (!expectedToken) {
      return Response.json(
        { error: "TELEMETRY_INGEST_TOKEN is not configured" },
        { status: 503 },
      );
    }
    if (!tokenMatches(request.headers.get("authorization"), expectedToken)) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }

    let result;
    try {
      result = await service.ingest(payload);
    } catch (error) {
      if (!(error instanceof TelemetryStorageError)) throw error;
      const status = error.code === "UNKNOWN_DEVICE"
        ? 404
        : error.code === "STORAGE_UNAVAILABLE"
          ? 503
          : 409;
      return Response.json({ error: error.code }, { status });
    }
    const status = result.status === "accepted"
      ? 202
      : result.status === "duplicate"
        ? 200
        : result.status === "invalid"
          ? 422
          : 409;
    return Response.json(result, { status });
  };
}
