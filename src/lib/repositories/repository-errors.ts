import type { PostgrestError } from "@supabase/supabase-js";

export type RepositoryErrorCode =
  | "UNAUTHENTICATED"
  | "ACCESS_DENIED"
  | "QUERY_FAILED"
  | "INVALID_DATA"
  | "CONFIGURATION_ERROR";

export class RepositoryError extends Error {
  constructor(
    public readonly code: RepositoryErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "RepositoryError";
  }
}

export function toRepositoryError(error: PostgrestError, resource: string): RepositoryError {
  if (error.code === "42501" || /row-level security|permission denied/i.test(error.message)) {
    return new RepositoryError(
      "ACCESS_DENIED",
      `${resource} 데이터에 접근할 권한이 없습니다. 조직 소속과 RLS 권한을 확인해 주세요.`,
      { cause: error },
    );
  }

  return new RepositoryError(
    "QUERY_FAILED",
    `${resource} 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.`,
    { cause: error },
  );
}
