/**
 * Weekly plan check ("Wochenplan-Abgleich"): what was planned in a week (strength
 * plans on their weekdays and planned sessions, e.g. from Claude) against what was
 * actually done, plus training that was not planned. Plain arithmetic, no AI; the
 * user's own Claude reads it via the connector to adjust next week. Pure (tested).
 */
import { addDays } from "@/lib/dates";
import { matchSessions, scheduleFor } from "./schedule";
import { workoutMinutes } from "./calc";

type ScheduleData = Parameters<typeof scheduleFor>[1];
type Workout = ScheduleData["workouts"][number] & { started_at?: string };
type Cardio = ScheduleData["cardio"][number] & { distance_km?: number | null };
type Session = NonNullable<ScheduleData["sessions"]>[number];

export interface ReviewData {
  plans: ScheduleData["plans"];
  templates: ScheduleData["templates"];
  workouts: Workout[];
  cardio: Cardio[];
  sessions: (Session & { details?: string | null })[];
}

export type ReviewStatus = "done" | "moved" | "missed" | "open";

export interface ReviewItem {
  /** The day it was planned for. */
  date: string;
  kind: "plan" | "session";
  id: string;
  name: string;
  /** "strength" for strength plans. */
  activity: string;
  intensity: string | null;
  planned: { minutes: number | null; km: number | null };
  /** done = on the planned day, moved = one day earlier or later, missed = past and not done, open = today or later. */
  status: ReviewStatus;
  doneOn: string | null;
  actual: { kind: "workout" | "cardio"; id: string; minutes: number | null; km: number | null } | null;
}

export interface ReviewExtra {
  date: string;
  kind: "workout" | "cardio";
  id: string;
  name: string | null;
  activity: string;
  minutes: number | null;
  km: number | null;
}

export interface PlanReview {
  from: string;
  to: string;
  items: ReviewItem[];
  /** Training that was done but not planned (routine cardio is left out: it is planned by its routine). */
  extras: ReviewExtra[];
  totals: {
    planned: number;
    done: number;
    moved: number;
    missed: number;
    open: number;
    extra: number;
    /** Share of the planned sessions up to today that were done (moved counts as done), 0–100; null when nothing was due yet. */
    adherence: number | null;
    /** Distance the planned sessions asked for, and all cardio distance of the week. */
    plannedKm: number;
    actualKm: number;
    /** Minutes the planned sessions asked for, and the minutes of the training that ticked them off. */
    plannedMin: number;
    actualMin: number;
  };
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export function planReview(from: string, to: string, today: string, data: ReviewData): PlanReview {
  const schedule = { plans: data.plans, templates: data.templates, workouts: data.workouts, cardio: data.cardio, sessions: data.sessions };
  const matched = matchSessions(schedule);
  const workoutById = new Map(data.workouts.map((w) => [w.id, w]));
  const cardioById = new Map(data.cardio.map((c) => [c.id, c]));
  const usedWorkouts = new Set<string>();
  const usedCardio = new Set<string>();
  for (const m of matched.values()) {
    if (m.workoutId) usedWorkouts.add(m.workoutId);
    if (m.cardioId) usedCardio.add(m.cardioId);
  }

  const actualOf = (workoutId?: string | null, cardioId?: string | null): ReviewItem["actual"] => {
    if (workoutId) {
      const w = workoutById.get(workoutId);
      return w ? { kind: "workout", id: w.id, minutes: w.started_at ? workoutMinutes(w.started_at, w.finished_at) : null, km: null } : null;
    }
    if (cardioId) {
      const c = cardioById.get(cardioId);
      return c ? { kind: "cardio", id: c.id, minutes: c.duration_min, km: c.distance_km ?? null } : null;
    }
    return null;
  };

  const items: ReviewItem[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const it of scheduleFor(d, schedule, matched)) {
      if (it.kind === "plan") {
        const finished = it.workoutId ? !!workoutById.get(it.workoutId)?.finished_at : false;
        if (it.workoutId) usedWorkouts.add(it.workoutId);
        items.push({
          date: d,
          kind: "plan",
          id: it.id,
          name: it.name,
          activity: "strength",
          intensity: null,
          planned: { minutes: null, km: null },
          status: finished ? "done" : d < today ? "missed" : "open",
          doneOn: finished ? d : null,
          actual: finished ? actualOf(it.workoutId) : null,
        });
      } else if (it.kind === "session" && it.status !== "rest") {
        const m = matched.get(it.id);
        items.push({
          date: d,
          kind: "session",
          id: it.id,
          name: it.name,
          activity: it.activity,
          intensity: it.intensity,
          planned: { minutes: it.minutes, km: it.distanceKm },
          status: m ? (m.date === d ? "done" : "moved") : d < today ? "missed" : "open",
          doneOn: m?.date ?? null,
          actual: m ? actualOf(m.workoutId, m.cardioId) : null,
        });
      }
    }
  }

  // A strength day without its own workout still counts when the same plan was trained a day
  // earlier or later (moved), or another workout was done that day instead (swapped).
  const free = (pred: (w: Workout) => boolean) => data.workouts.find((w) => w.finished_at && !usedWorkouts.has(w.id) && pred(w));
  for (const i of items) {
    if (i.kind !== "plan" || i.status === "done") continue;
    const moved = free(
      (w) => w.plan_id === i.id && (w.workout_date === addDays(i.date, 1) || w.workout_date === addDays(i.date, -1)) && w.workout_date >= from && w.workout_date <= to,
    );
    const swapped = moved ? undefined : free((w) => w.workout_date === i.date);
    const w = moved ?? swapped;
    if (!w) continue;
    usedWorkouts.add(w.id);
    i.status = moved ? "moved" : "done";
    i.doneOn = w.workout_date;
    i.actual = actualOf(w.id);
  }

  // routine cardio counts as planned by its routine, not as extra
  const routineIds = new Set(data.templates.map((t) => t.id));
  const extras: ReviewExtra[] = [
    ...data.workouts
      .filter((w) => w.workout_date >= from && w.workout_date <= to && w.finished_at && !usedWorkouts.has(w.id))
      .map((w) => ({
        date: w.workout_date,
        kind: "workout" as const,
        id: w.id,
        name: w.name,
        activity: "strength",
        minutes: w.started_at ? workoutMinutes(w.started_at, w.finished_at) : null,
        km: null,
      })),
    ...data.cardio
      .filter((c) => c.session_date >= from && c.session_date <= to && !usedCardio.has(c.id) && !(c.template_id && routineIds.has(c.template_id)))
      .map((c) => ({
        date: c.session_date,
        kind: "cardio" as const,
        id: c.id,
        name: c.sport_name ?? c.notes,
        activity: c.activity,
        minutes: c.duration_min,
        km: c.distance_km ?? null,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const count = (s: ReviewStatus) => items.filter((i) => i.status === s).length;
  const done = count("done");
  const moved = count("moved");
  const missed = count("missed");
  const due = done + moved + missed;
  const weekCardio = data.cardio.filter((c) => c.session_date >= from && c.session_date <= to);
  return {
    from,
    to,
    items,
    extras,
    totals: {
      planned: items.length,
      done,
      moved,
      missed,
      open: count("open"),
      extra: extras.length,
      adherence: due ? Math.round(((done + moved) / due) * 100) : null,
      plannedKm: round1(items.reduce((a, i) => a + (i.planned.km ?? 0), 0)),
      actualKm: round1(weekCardio.reduce((a, c) => a + (c.distance_km ?? 0), 0)),
      plannedMin: items.reduce((a, i) => a + (i.planned.minutes ?? 0), 0),
      actualMin: items.reduce((a, i) => a + (i.actual?.minutes ?? 0), 0),
    },
  };
}
