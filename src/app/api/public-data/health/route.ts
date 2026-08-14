import { NextResponse } from "next/server";

import { checkPublicDataHealth } from "@/lib/public-data/health-service";
import { fetchPublicData } from "@/lib/public-data/route-handler";
import { addPublicDataCorsHeaders, publicDataOptions } from "@/lib/public-data/cors";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const health = await checkPublicDataHealth(fetchPublicData);
  return addPublicDataCorsHeaders(NextResponse.json(health, {
    status: health.healthy ? 200 : 503, headers: { "Cache-Control": "no-store" },
  }), request.headers.get("origin")) as NextResponse;
}

export const OPTIONS = publicDataOptions;
