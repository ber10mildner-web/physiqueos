/**
 * What kind of sport the user does. Pure (tested).
 * The type decides which parts of Visely come first (stage 2); the goal text
 * and details are the user's own words for Claude to build a plan from.
 */
export const SPORT_TYPES = ["gym", "endurance", "hybrid", "team", "general"] as const;
export type SportType = (typeof SPORT_TYPES)[number];

export function isSportType(v: unknown): v is SportType {
  return typeof v === "string" && (SPORT_TYPES as readonly string[]).includes(v);
}

/** Whole weeks (rounded up) from `today` to `goalDate`; 0 on the day, negative once past. null without a date. */
export function weeksUntil(today: string, goalDate: string | null): number | null {
  if (!goalDate) return null;
  const days = Math.round((Date.parse(`${goalDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (!Number.isFinite(days)) return null;
  return days >= 0 ? Math.ceil(days / 7) : -Math.ceil(-days / 7);
}

/** Days from `today` to `goalDate` (negative once past). */
export function daysUntil(today: string, goalDate: string | null): number | null {
  if (!goalDate) return null;
  const days = Math.round((Date.parse(`${goalDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  return Number.isFinite(days) ? days : null;
}
