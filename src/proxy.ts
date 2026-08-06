import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/risk/:path*",
    "/monitoring/:path*",
    "/alerts/:path*",
    "/analytics/:path*",
    "/operations/:path*",
    "/settings/:path*",
  ],
};
