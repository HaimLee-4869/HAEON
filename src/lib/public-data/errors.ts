export type PublicDataErrorCode =
  | "CONFIGURATION"
  | "TIMEOUT"
  | "NETWORK"
  | "HTTP"
  | "AUTHENTICATION"
  | "UPSTREAM_ERROR"
  | "NO_DATA"
  | "PARSE";

export class PublicDataError extends Error {
  constructor(
    message: string,
    public readonly code: PublicDataErrorCode,
    public readonly options: { status?: number; upstreamCode?: string; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "PublicDataError";
  }
}

export class PublicDataNoDataError extends PublicDataError {
  constructor(message = "공공데이터 응답에 데이터가 없습니다.", upstreamCode?: string) {
    super(message, "NO_DATA", { upstreamCode });
    this.name = "PublicDataNoDataError";
  }
}

export function isPublicDataError(error: unknown): error is PublicDataError {
  return error instanceof PublicDataError;
}
