/**
 * Daily tips for the start page: plain rules on the user's own data, no AI.
 * Pure (tested). Returns at most `limit` tips, most important first; the texts
 * live in the dictionary (t.tips) with the params filled in.
 */
import { extraCarbsForSession } from "./nutrition";
import { enduranceFirst, strengthFocus, type Intensity, type PlannedActivity, type SportType } from "./index";
import type { Level } from "./recovery";

export type TipKey =
  | "recoveryEaseOff"
  | "recoveryRest"
  | "carbsAfterLong"
  | "electrolytes"
  | "sleepLighterStrength"
  | "sleepShort"
  | "proteinLow"
  | "carbsBeforeHard"
  | "carbsBeforeLong"
  | "longEasy"
  | "fiberLow"
  | "raceSoon"
  | "taper"
  | "moveAgain"
  | "restDay";

export interface Tip {
  key: TipKey;
  params: Record<string, string | number>;
}

export interface TipInput {
  sport: SportType | null;
  recovery: Level | null;
  weightKg: number | null;
  /** Cardio done yesterday (endurance sessions). */
  yesterdayCardio: { activity: string; minutes: number; distance_km: number | null }[];
  /** What is planned today (planned sessions, plans with today's weekday, cardio routines). */
  todayPlanned: { activity: PlannedActivity | "cardio"; intensity: Intensity | null; minutes: number | null }[];
  /**
   * Yesterday's intake against the goal (null when nothing was logged or no goal). fiber is null
   * when too few entries had a fibre value to judge it (same 70 % rule as the nutrient hints).
   */
  yesterday: { protein: number; proteinGoal: number; carbs: number; carbsGoal: number; fiber: number | null; fiberGoal: number } | null;
  /** Nights under 6 h among the last 3. */
  shortNights: number;
  daysToGoal: number | null;
  /** Days since the last workout or cardio (null = never). */
  daysSinceTraining: number | null;
}

const ENDURANCE = new Set(["run", "bike", "swim", "row", "hike", "elliptical", "stairs", "walk"]);

export function dailyTips(i: TipInput, limit = 3): Tip[] {
  const out: { tip: Tip; prio: number }[] = [];
  const add = (prio: number, key: TipKey, params: Tip["params"] = {}) => out.push({ prio, tip: { key, params } });
  const planned = i.todayPlanned.filter((p) => p.activity !== "rest");
  // hard = intensity; long = 90 min or more at an easy or moderate pace (a long easy run is not "hard")
  const hardToday = planned.some((p) => p.intensity === "hard" || p.intensity === "race");
  const longToday = !hardToday && planned.some((p) => (p.minutes ?? 0) >= 90 && p.activity !== "strength");
  const strengthToday = planned.some((p) => p.activity === "strength");
  const endurance = enduranceFirst(i.sport);
  // endurance sports weigh recovery higher than a pure gym routine
  const recoveryWeight = endurance ? 10 : 0;

  if (i.recovery === "red") {
    if (hardToday || longToday) add(100 + recoveryWeight, "recoveryEaseOff");
    else add(90 + recoveryWeight, "recoveryRest");
  }

  const long = [...i.yesterdayCardio].filter((c) => ENDURANCE.has(c.activity)).sort((a, b) => b.minutes - a.minutes)[0];
  if (long && i.weightKg) {
    const g = extraCarbsForSession(long.minutes, i.weightKg);
    if (g > 0) {
      add(80, "carbsAfterLong", { what: long.distance_km ? `${Math.round(long.distance_km * 10) / 10} km` : `${long.minutes} min`, activity: long.activity, g });
      if (long.minutes >= 90) add(50, "electrolytes");
    }
  }

  if (i.shortNights >= 2) {
    if (strengthToday) add(85, "sleepLighterStrength", { n: i.shortNights });
    else add(60, "sleepShort", { n: i.shortNights });
  }

  const y = i.yesterday;
  if (y && strengthFocus(i.sport) && y.proteinGoal > 0 && y.protein < y.proteinGoal * 0.8) add(70, "proteinLow", { g: Math.round(y.protein), goal: y.proteinGoal });
  if (y && endurance && (hardToday || longToday) && y.carbsGoal > 0 && y.carbs < y.carbsGoal * 0.75)
    add(75, hardToday ? "carbsBeforeHard" : "carbsBeforeLong", { g: Math.round(y.carbs), goal: y.carbsGoal });
  if (y && y.fiber !== null && y.fiberGoal > 0 && y.fiber < y.fiberGoal * 0.7) add(30, "fiberLow", { g: Math.round(y.fiber), goal: y.fiberGoal });

  if (i.daysToGoal !== null && i.daysToGoal >= 0) {
    if (i.daysToGoal <= 2) add(95, "raceSoon", { n: i.daysToGoal });
    else if (endurance && i.daysToGoal <= 14) add(65, "taper", { n: i.daysToGoal });
  }

  // "good recovery, go hard" is already said by the recovery card; a long easy day gets its pacing hint
  if (longToday && i.recovery !== "red") add(40, "longEasy");
  if (i.daysSinceTraining !== null && i.daysSinceTraining >= 5 && i.recovery !== "red") add(45, "moveAgain", { n: i.daysSinceTraining });
  if (!planned.length && endurance && i.recovery !== "red" && (i.daysSinceTraining ?? 99) < 5) add(20, "restDay");

  return out
    .sort((a, b) => b.prio - a.prio)
    .slice(0, limit)
    .map((x) => x.tip);
}
