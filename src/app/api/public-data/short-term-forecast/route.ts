import { createPublicDataRoute } from "@/lib/public-data/route-handler";
export const runtime = "nodejs";
export const GET = createPublicDataRoute("short-term-forecast");
