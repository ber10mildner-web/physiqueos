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

/**
 * Users can pick several kinds of sport (e.g. gym + team sport). The rest of
 * Visely (start page order, recovery, tips, macro split) works with one
 * combined type:
 * - strength (gym) together with endurance or team sport, or hybrid itself → hybrid
 * - endurance together with team sport → endurance (both run, endurance tips fit better)
 * - "general" only counts when nothing else is picked
 */
export function combinedSport(types: readonly SportType[]): SportType | null {
  const set = new Set(types.filter(isSportType));
  if (!set.size) return null;
  if (set.has("hybrid")) return "hybrid";
  const strength = set.has("gym");
  const endurance = set.has("endurance");
  const team = set.has("team");
  if (strength && (endurance || team)) return "hybrid";
  if (endurance) return "endurance";
  if (team) return "team";
  if (strength) return "gym";
  return "general";
}

/** Cleans a stored or sent list: known types only, no duplicates, in Visely's order. */
export function normalizeSportTypes(v: unknown): SportType[] {
  const list = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  return SPORT_TYPES.filter((x) => list.includes(x));
}

/** Own sports the user added, e.g. "Volleyball". Trimmed, max 40 characters, no duplicates (case ignored), at most 30. */
export const MAX_CUSTOM_SPORTS = 30;
export function normalizeCustomSports(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const raw of v) {
    if (typeof raw !== "string") continue;
    const name = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    if (name && !out.some((o) => o.toLowerCase() === name.toLowerCase())) out.push(name);
  }
  return out.slice(0, MAX_CUSTOM_SPORTS);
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

/** What a planned session is (same list as the check in the planned_sessions migration). */
export const PLANNED_ACTIVITIES = ["run", "bike", "swim", "walk", "row", "hike", "strength", "mobility", "rest", "race", "other"] as const;
export type PlannedActivity = (typeof PLANNED_ACTIVITIES)[number];
export const INTENSITIES = ["easy", "moderate", "hard", "race"] as const;
export type Intensity = (typeof INTENSITIES)[number];

export interface PlannedSession {
  id: string;
  session_date: string;
  activity: PlannedActivity;
  title: string;
  details: string | null;
  duration_min: number | null;
  distance_km: number | null;
  intensity: Intensity | null;
  source: "manual" | "claude";
}

/** Endurance-type sports see endurance things (weekly km, recovery, carbs) first. */
export const enduranceFirst = (s: SportType | null): boolean => s === "endurance" || s === "hybrid" || s === "team";
/** Strength things (strength trend, protein) matter for these. */
export const strengthFocus = (s: SportType | null): boolean => s === null || s === "gym" || s === "hybrid" || s === "general";
