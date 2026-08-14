import { createPublicDataRoute } from "@/lib/public-data/route-handler";
import { publicDataOptions } from "@/lib/public-data/cors";
export const runtime = "nodejs";
export const GET = createPublicDataRoute("tidal-observation");
export const OPTIONS = publicDataOptions;
