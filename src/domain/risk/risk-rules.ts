import type { RiskFactor, RiskLevel } from "./risk-types.ts";

export const RISK_SCORE_LIMIT = 100;

export const RISK_LEVEL_THRESHOLDS = {
  caution: 20,
  warning: 45,
  danger: 70,
} as const;

export function getRiskLevel(score: number): RiskLevel {
  if (score >= RISK_LEVEL_THRESHOLDS.danger) return "danger";
  if (score >= RISK_LEVEL_THRESHOLDS.warning) return "warning";
  if (score >= RISK_LEVEL_THRESHOLDS.caution) return "caution";
  return "safe";
}

export function createFactor(
  code: RiskFactor["code"],
  category: RiskFactor["category"],
  score: number,
  description: string,
): RiskFactor {
  return { code, category, score, description };
}

export function highestFiniteValue(...values: Array<number | null | undefined>): number | null {
  const finiteValues = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return finiteValues.length > 0 ? Math.max(...finiteValues) : null;
}
