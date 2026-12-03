/**
 * How to colour a calorie balance (eaten minus burned). Pure (tested).
 *
 * The calorie target already contains the planned deficit or surplus, so the
 * planned balance is target minus burn. A balance close to that plan is good;
 * a deficit clearly bigger than planned is a warning (in a cut it costs
 * muscle), a clear surplus over the plan is shown like before.
 */
export type BalanceTone = "good" | "deficit" | "surplus";

/** Allowed miss per day before the balance counts as off plan. */
export const BALANCE_SLACK_KCAL = 300;

export function balanceTone(actual: number, planned: number | null, days = 1): BalanceTone {
  if (planned === null) return actual > 0 ? "surplus" : "good";
  const diff = (actual - planned) / Math.max(days, 1);
  if (diff < -BALANCE_SLACK_KCAL) return "deficit";
  if (diff > BALANCE_SLACK_KCAL) return "surplus";
  return "good";
}

export const balanceToneClass: Record<BalanceTone, string> = { good: "text-fiber", deficit: "text-warn", surplus: "text-carbs" };
