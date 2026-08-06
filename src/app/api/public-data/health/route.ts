import { NextResponse } from "next/server";

import { checkPublicDataHealth } from "@/lib/public-data/health-service";
import { fetchPublicData } from "@/lib/public-data/route-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const health = await checkPublicDataHealth(fetchPublicData);
  return NextResponse.json(health, {
    status: health.healthy ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
