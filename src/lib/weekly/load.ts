import "server-only";
/** Loads the weekly summary for one user: the week page numbers plus the Sunday check-in verdict. */
import type { Ctx } from "@/lib/data";
import { weekSummary } from "@/lib/week";
import { loadCoach } from "@/lib/coach";
import { loadProgress } from "@/lib/progress-data";
import { getDictionary, type Locale } from "@/lib/i18n";
import { buildDigest, digestWeekStart, type Digest } from "./digest";

export interface WeeklyDigest extends Digest {
  monday: string;
  sunday: string;
}

export async function loadWeeklyDigest(today: string, locale: Locale, ctx?: Ctx): Promise<WeeklyDigest> {
  const monday = digestWeekStart(today);
  const [w, coach] = await Promise.all([weekSummary(monday, today, ctx, locale), loadCoach(today, ctx)]);
  const progress = await loadProgress(today, coach, ctx).catch(() => null);
  const digest = buildDigest(
    {
      monday: w.monday,
      sunday: w.sunday,
      loggedDays: w.loggedDays,
      avgKcal: w.avgKcal,
      avgTarget: w.avgTarget,
      avgProtein: w.avgProtein,
      proteinGoal: w.proteinGoal,
      avgFiber: w.avgFiber,
      fiberGoal: w.fiberGoal,
      weightChange: w.weight.change,
      workouts: w.training.workouts,
      cardioSessions: w.training.cardioSessions,
      verdict: progress?.verdict ?? null,
      plan: w.plan,
    },
    getDictionary(locale),
    locale,
  );
  return { ...digest, monday: w.monday, sunday: w.sunday };
}
