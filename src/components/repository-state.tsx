"use client";
import { RefreshCw } from "lucide-react";
import type { SnapshotStatus } from "@/hooks/use-repository-snapshot";

export function RepositoryState({ status, error, onRetry }: { status: SnapshotStatus; error: string | null; onRetry: () => void }) {
  const message = status === "loading" ? "데이터를 불러오는 중입니다." : status === "empty" ? "표시할 데이터가 없습니다." : status === "UNAUTHENTICATED" ? "로그인 세션이 만료되었습니다. 다시 로그인해 주세요." : status === "ACCESS_DENIED" ? "이 조직의 데이터에 접근할 권한이 없습니다." : error ?? "데이터 조회 중 오류가 발생했습니다.";
  return <section className="panel repository-state" role={status === "error" ? "alert" : "status"}><p>{message}</p>{status !== "loading" && <button type="button" onClick={onRetry}><RefreshCw aria-hidden="true" /> 다시 시도</button>}</section>;
}
