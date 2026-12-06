import "server-only";
import type { Ctx } from "@/lib/data";
import { getDiaryRange, getGoalOn, getLatestWeight } from "@/lib/data";
import { getHealthRange } from "@/lib/data/health";
import { listCardio, listCardioTemplates, listPlans, listWorkouts } from "@/lib/data/training";
import { getSportProfile, listPlannedSessions, type SportProfile } from "@/lib/data/sport";
import { addDays, startOfWeek } from "@/lib/dates";
import { sumItems } from "@/lib/nutrition/calc";
import { workoutMinutes } from "@/lib/training/calc";
import { paceLabel } from "@/lib/training/pace";
import { missedSessions, scheduleFor, type ScheduleItem } from "@/lib/training/schedule";
import { planReview, type PlanReview } from "@/lib/training/plan-review";
import { daysUntil, weeksUntil, type PlannedSession } from "@/lib/sport";
import { computeRecovery, type Recovery } from "@/lib/sport/recovery";
import { dailyTips, type Tip, type TipInput } from "@/lib/sport/tips";
import type { CardioSession, CardioTemplate, DailyHealth, Workout, WorkoutPlan } from "@/lib/data/types";

export interface Volume {
  km: number;
  minutes: number;
  sessions: number;
  /** Average running pace ("m:ss" per km) of runs with a distance. */
  runPace: string | null;
}

export interface SportDay {
  sport: SportProfile;
  daysToGoal: number | null;
  weeksToGoal: number | null;
  recovery: Recovery | null;
  tips: Tip[];
  /** Planned sessions from today on (next 14 days). */
  upcoming: PlannedSession[];
  /**
   * This week's planned strength days and sessions (no rest days, no routines), counted exactly like
   * the weekly plan check: done includes sessions moved by a day, due = done + moved + missed.
   */
  planWeek: { planned: number; done: number; due: number; open: number };
  /** Planned sessions of the last 7 days that were not done. */
  missed: PlannedSession[];
  /** Endurance volume (cardio) this week so far and last week. */
  volume: { thisWeek: Volume; lastWeek: Volume };
  /** Raw data, so the start page needs no second query. */
  workouts: Workout[];
  cardio: CardioSession[];
  sessions: PlannedSession[];
  plans: WorkoutPlan[];
  templates: CardioTemplate[];
}

const volumeOf = (xs: CardioSession[]): Volume => {
  const runs = xs.filter((c) => c.activity === "run" && c.distance_km);
  return {
    km: Math.round(xs.reduce((a, c) => a + (c.distance_km ?? 0), 0) * 10) / 10,
    minutes: xs.reduce((a, c) => a + c.duration_min, 0),
    sessions: xs.length,
    runPace: paceLabel(runs.reduce((a, c) => a + (c.distance_km ?? 0), 0), runs.reduce((a, c) => a + c.duration_min, 0)),
  };
};

/** Everything the sport parts of the start page (and Claude's overview) need for one day. */
export async function loadSportDay(today: string, ctx?: Ctx): Promise<SportDay> {
  const from = addDays(today, -28);
  const monday = startOfWeek(today);
  const yesterday = addDays(today, -1);
  const [sport, workouts, cardio, health, sessions, plans, templates, yEntries, yGoal, weight] = await Promise.all([
    getSportProfile(ctx),
    listWorkouts({ from, limit: 100 }, ctx),
    listCardio({ from }, ctx),
    getHealthRange(addDays(today, -30), today, ctx).catch(() => [] as DailyHealth[]),
    listPlannedSessions(addDays(monday, -7), addDays(today, 14), ctx),
    listPlans(ctx),
    listCardioTemplates(ctx),
    getDiaryRange(yesterday, yesterday, ctx),
    getGoalOn(yesterday, ctx),
    getLatestWeight(ctx),
  ]);

  const load = [
    ...workouts.map((w) => ({ date: w.workout_date, minutes: workoutMinutes(w.started_at, w.finished_at) ?? (w.finished_at ? 60 : 0), effort: w.effort })),
    ...cardio.map((c) => ({ date: c.session_date, minutes: c.duration_min, effort: c.effort })),
  ];
  const recovery = computeRecovery(today, health, load);

  const daysToGoal = daysUntil(today, sport.sport_goal_date);
  const schedule = { plans, templates, workouts, cardio, sessions };
  const todays: ScheduleItem[] = scheduleFor(today, schedule);
  const todayPlanned = todays.flatMap((it): TipInput["todayPlanned"] =>
    it.kind === "session"
      ? [{ activity: it.activity as PlannedSession["activity"], intensity: it.intensity as PlannedSession["intensity"], minutes: it.minutes }]
      : it.kind === "plan" && it.status !== "done"
        ? [{ activity: "strength" as const, intensity: null, minutes: null }]
        : it.kind === "routine" && it.status === "open"
          ? [{ activity: "cardio" as const, intensity: null, minutes: it.minutes }]
          : [],
  );
  const lastNights = [0, 1, 2].map((n) => health.find((h) => h.entry_date === addDays(today, -n))?.sleep_minutes ?? null);
  const shortNights = lastNights.filter((m) => m !== null && m < 360).length;
  const lastTraining = load.filter((s) => s.date < today && s.minutes > 0).map((s) => s.date).sort().at(-1) ?? null;
  const yTotals = yEntries.length ? sumItems(yEntries) : null;

  const tips = dailyTips({
    sport: sport.sport_type,
    recovery: recovery?.level ?? null,
    weightKg: weight?.weight_kg ?? null,
    yesterdayCardio: cardio.filter((c) => c.session_date === yesterday).map((c) => ({ activity: c.activity, minutes: c.duration_min, distance_km: c.distance_km })),
    todayPlanned,
    yesterday:
      yTotals && yGoal
        ? {
            protein: yTotals.protein_g.value,
            proteinGoal: yGoal.protein_g,
            carbs: yTotals.carbs_g.value,
            carbsGoal: yGoal.carbs_g,
            fiber: yTotals.fiber_g.of > 0 && yTotals.fiber_g.known / yTotals.fiber_g.of >= 0.7 ? yTotals.fiber_g.value : null,
            fiberGoal: yGoal.fiber_g,
          }
        : null,
    shortNights,
    daysToGoal,
    daysSinceTraining: lastTraining ? daysUntil(lastTraining, today) : null,
  });

  // plan progress this week, the same numbers as the weekly plan check (moved sessions count as done)
  const sunday = addDays(monday, 6);
  const week = planReview(monday, sunday, today, { ...schedule, sessions: sessions.filter((s) => s.session_date <= sunday) }).totals;
  const planWeek = { planned: week.planned, done: week.done + week.moved, due: week.done + week.moved + week.missed, open: week.open };
  const missed = missedSessions(today, schedule);

  return {
    sport,
    daysToGoal,
    weeksToGoal: weeksUntil(today, sport.sport_goal_date),
    recovery,
    tips,
    upcoming: sessions.filter((s) => s.session_date >= today),
    planWeek,
    missed,
    volume: {
      thisWeek: volumeOf(cardio.filter((c) => c.session_date >= monday && c.session_date <= today)),
      lastWeek: volumeOf(cardio.filter((c) => c.session_date >= addDays(monday, -7) && c.session_date < monday)),
    },
    workouts,
    cardio,
    sessions,
    plans,
    templates,
  };
}

/**
 * Weekly plan check for `monday`..Sunday: planned against done (one day around the
 * week is loaded, so a session moved by a day still counts), plus the sessions
 * already planned for the week after.
 */
export async function loadPlanReview(monday: string, today: string, ctx?: Ctx): Promise<PlanReview & { nextWeek: PlannedSession[] }> {
  const sunday = addDays(monday, 6);
  const [workouts, cardio, sessions, plans, templates] = await Promise.all([
    listWorkouts({ from: addDays(monday, -1), to: addDays(sunday, 1), limit: 100 }, ctx),
    listCardio({ from: addDays(monday, -1), to: addDays(sunday, 1) }, ctx),
    listPlannedSessions(monday, addDays(sunday, 7), ctx),
    listPlans(ctx),
    listCardioTemplates(ctx),
  ]);
  const review = planReview(monday, sunday, today, { plans, templates, workouts, cardio, sessions: sessions.filter((s) => s.session_date <= sunday) });
  return { ...review, nextWeek: sessions.filter((s) => s.session_date > sunday) };
}
