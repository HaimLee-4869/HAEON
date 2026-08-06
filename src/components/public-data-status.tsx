import { AlertCircle, LoaderCircle } from "lucide-react";
import type { PublicDataIssue, PublicDataLoadStatus } from "@/lib/public-data/dashboard-types";

export function PublicDataStatus({ status, issues }: { status: PublicDataLoadStatus; issues: readonly PublicDataIssue[] }) {
  if (status === "fresh") return <span className="data-state fresh">공공 관측 데이터</span>;
  if (status === "loading") return <span className="data-state loading"><LoaderCircle className="spin" />불러오는 중</span>;
  const noData = issues.length > 0 && issues.every((issue) => issue.code === "NO_DATA");
  return (
    <span className={`data-state ${status}`} title={issues.map((issue) => `${issue.service}: ${issue.message}`).join("\n")}>
      <AlertCircle />{status === "stale" ? "최근 정상값" : noData ? "데이터 없음" : "조회 오류"}
    </span>
  );
}
