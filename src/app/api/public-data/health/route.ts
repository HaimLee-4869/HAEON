import { NextResponse } from "next/server";

import { isPublicDataError } from "@/lib/public-data/errors";
import { fetchPublicData } from "@/lib/public-data/route-handler";
import type { PublicDataService } from "@/lib/public-data/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const services: PublicDataService[] = [
  "weather-alert", "short-term-forecast", "wave-observation", "tidal-current",
  "tidal-observation", "tide-forecast", "ocean-buoy", "marine-forecast",
];

export async function GET(): Promise<NextResponse> {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const checks = [];
  for (const service of services) {
    const startedAt = Date.now();
    try {
      const result = await fetchPublicData(service);
      checks.push({ service, status: "ok" as const, itemCount: result.items.length, code: null, upstreamStatus: 200, durationMs: Date.now() - startedAt });
    } catch (error: unknown) {
      const code = isPublicDataError(error) ? error.code : "UPSTREAM_ERROR";
      const upstreamStatus = isPublicDataError(error) ? error.options.status ?? null : null;
      checks.push({ service, status: code === "NO_DATA" ? "no-data" as const : "error" as const, itemCount: null, code, upstreamStatus, durationMs: Date.now() - startedAt });
    }
  }
  const healthy = checks.every((check) => check.status !== "error");
  return NextResponse.json({ healthy, checkedAt: new Date().toISOString(), services: checks }, {
    status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
