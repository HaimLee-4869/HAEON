import type { NextRequest } from "next/server";

const DEFAULT_ALLOWED_ORIGINS = new Set([
  "http://localhost:8081",
  "http://localhost:19006",
  "https://haeon-safe.vercel.app",
]);

function allowedOrigins(): Set<string> {
  const configured = (process.env.PUBLIC_DATA_CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
}

export function isPublicDataOriginAllowed(origin: string | null): boolean {
  return origin === null || allowedOrigins().has(origin);
}

export function addPublicDataCorsHeaders(response: Response, origin: string | null): Response {
  response.headers.append("Vary", "Origin");
  response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (origin && isPublicDataOriginAllowed(origin)) response.headers.set("Access-Control-Allow-Origin", origin);
  return response;
}

export function withPublicDataCors<T extends (request: NextRequest) => Promise<Response>>(handler: T) {
  return async (request: NextRequest): Promise<Response> =>
    addPublicDataCorsHeaders(await handler(request), request.headers.get("origin"));
}

export function publicDataOptions(request: NextRequest): Response {
  const origin = request.headers.get("origin");
  const response = new Response(null, { status: isPublicDataOriginAllowed(origin) ? 204 : 403 });
  return addPublicDataCorsHeaders(response, origin);
}
