import "server-only";

import { PublicDataError, isPublicDataError } from "./errors";
import type { PublicDataService, QueryValue } from "./types";

export interface HttpClientOptions {
  timeoutMs: number;
  retries: number;
  retryDelayMs: number;
  fetchImpl?: typeof fetch;
}

export class PublicDataHttpClient {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: HttpClientOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async get(url: string, query: Record<string, QueryValue>, service?: PublicDataService): Promise<string> {
    const target = new URL(url);
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) target.searchParams.set(key, String(value));
    });

    let lastError: unknown;
    for (let attempt = 0; attempt <= this.options.retries; attempt += 1) {
      try {
        const response = await this.fetchImpl(target, {
          headers: { Accept: "application/json, application/xml, text/xml" },
          signal: AbortSignal.timeout(this.options.timeoutMs),
          cache: "no-store",
        });
        const body = await response.text();
        if (process.env.NODE_ENV === "development") {
          const safeTarget = new URL(target);
          for (const key of [...safeTarget.searchParams.keys()]) {
            if (key.toLowerCase() === "servicekey") safeTarget.searchParams.set(key, "[REDACTED]");
          }
          const credential = String(query.ServiceKey ?? query.serviceKey ?? "");
          const encodedCredential = credential ? encodeURIComponent(credential) : "";
          const safeBody = [credential, encodedCredential]
            .filter((value) => value.length > 0)
            .reduce((value, secret) => value.replaceAll(secret, "[REDACTED]"), body)
            .slice(0, 500);
          console.info("[public-data:upstream]", {
            service: service ?? "unknown", status: response.status,
            contentType: response.headers.get("content-type"), url: safeTarget.toString(), body: safeBody,
          });
        }
        if (!response.ok) {
          throw new PublicDataError(`공공데이터 HTTP 오류: ${response.status}`, "HTTP", {
            status: response.status,
          });
        }
        return body;
      } catch (error) {
        lastError = error;
        const timedOut = error instanceof DOMException && error.name === "TimeoutError";
        const retryable = timedOut || !isPublicDataError(error) || (error.options.status ?? 0) >= 500;
        if (!retryable || attempt === this.options.retries) break;
        await new Promise((resolve) => setTimeout(resolve, this.options.retryDelayMs * 2 ** attempt));
      }
    }
    if (lastError instanceof DOMException && lastError.name === "TimeoutError") {
      throw new PublicDataError("공공데이터 요청 시간이 초과되었습니다.", "TIMEOUT", { cause: lastError });
    }
    if (isPublicDataError(lastError)) throw lastError;
    throw new PublicDataError("공공데이터 네트워크 요청에 실패했습니다.", "NETWORK", { cause: lastError });
  }
}
