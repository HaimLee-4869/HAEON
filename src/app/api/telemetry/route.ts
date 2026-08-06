import { MockTelemetryDbAdapter } from "@/lib/telemetry/mock-telemetry-db-adapter";
import { TelemetryIngestionService } from "@/lib/telemetry/telemetry-ingestion-service";
import { createTelemetryPostHandler } from "@/lib/telemetry/telemetry-route-handler";

export const runtime = "nodejs";

// Deliberately mock-only until the live DB migration and security review are complete.
const telemetryDb = new MockTelemetryDbAdapter();
const telemetryService = new TelemetryIngestionService(telemetryDb);

export const POST = createTelemetryPostHandler(telemetryService);
