import { createTelemetryDbAdapter } from "@/lib/telemetry/telemetry-adapter-factory";
import { TelemetryIngestionService } from "@/lib/telemetry/telemetry-ingestion-service";
import { createTelemetryPostHandler } from "@/lib/telemetry/telemetry-route-handler";

export const runtime = "nodejs";

const telemetryDb = createTelemetryDbAdapter();
const telemetryService = new TelemetryIngestionService(telemetryDb);

export const POST = createTelemetryPostHandler(telemetryService);
