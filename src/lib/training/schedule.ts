/**
 * What is planned on a day: strength plans scheduled on that weekday and cardio
 * routines that repeat on it, plus whatever was actually done. Pure (tested).
 */
import { addDays, weekdayOf } from "@/lib/dates";

interface PlanLike {
  id: string;
  name: string;
  schedule_days: number[];
  exercises: unknown[];
}
interface TemplateLike {
  id: string;
  name: string;
  duration_min: number;
  auto_days: number[];
  auto_from: string;
}
interface WorkoutLike {
  id: string;
  plan_id: string | null;
  name: string;
  workout_date: string;
  finished_at: string | null;
}
interface CardioLike {
  id: string;
  session_date: string;
  template_id: string | null;
  activity: string;
  duration_min: number;
  notes: string | null;
  /** Own sport such as "Volleyball". */
  sport_name?: string | null;
}

interface SessionLike {
  id: string;
  session_date: string;
  activity: string;
  title: string;
  duration_min: number | null;
  distance_km: number | null;
  intensity: string | null;
}

const CARDIO_MATCH: Record<string, string[]> = { run: ["run"], bike: ["bike"], swim: ["swim"], walk: ["walk", "hike"], hike: ["hike", "walk"], row: ["row"], race: ["run", "bike", "swim"] };

export type ScheduleItem =
  | { kind: "plan"; id: string; name: string; exercises: number; status: "open" | "active" | "done"; workoutId: string | null }
  | { kind: "routine"; id: string; name: string; minutes: number; status: "open" | "done" }
  | { kind: "workout"; id: string; name: string; status: "active" | "done" }
  | { kind: "cardio"; id: string; name: string | null; activity: string; minutes: number; status: "done" }
  /**
   * A session from the training plan (e.g. written by Claude); done once a matching workout or cardio is logged
   * that day, or a matching cardio one day earlier or later (`doneOn` then names that day).
   */
  | { kind: "session"; id: string; name: string; activity: string; minutes: number | null; distanceKm: number | null; intensity: string | null; status: "open" | "done" | "rest"; doneOn?: string };

type ScheduleData = { plans: PlanLike[]; templates: TemplateLike[]; workouts: WorkoutLike[]; cardio: CardioLike[]; sessions?: SessionLike[] };

/**
 * Which planned sessions are done, and by which workout or cardio. Same day first,
 * then a matching cardio one day later or earlier that no session of its own day
 * took (a run moved by a day still counts). Routine cardio and workouts of a
 * strength plan scheduled that day are left to their routine or plan.
 */
export function matchSessions(data: ScheduleData): Map<string, { date: string; cardioId?: string; workoutId?: string }> {
  const out = new Map<string, { date: string; cardioId?: string; workoutId?: string }>();
  const usedCardio = new Set<string>();
  const usedWorkouts = new Set<string>();
  const sessions = [...(data.sessions ?? [])].filter((s) => s.activity !== "rest").sort((a, b) => a.session_date.localeCompare(b.session_date));
  const routineDays = (date: string) => data.templates.filter((t) => t.auto_days.includes(weekdayOf(date)) && t.auto_from <= date).map((t) => t.id);
  const freeCardio = (date: string, activity: string) => {
    const fits = CARDIO_MATCH[activity];
    const routines = routineDays(date);
    return data.cardio.find(
      (c) => c.session_date === date && !usedCardio.has(c.id) && !(c.template_id && routines.includes(c.template_id)) && (!fits || fits.includes(c.activity)),
    );
  };
  for (const s of sessions) {
    if (s.activity === "strength") {
      const planned = data.plans.filter((p) => p.schedule_days.includes(weekdayOf(s.session_date))).map((p) => p.id);
      const w = data.workouts.find((x) => x.workout_date === s.session_date && x.finished_at && !usedWorkouts.has(x.id) && !(x.plan_id && planned.includes(x.plan_id)));
      if (w) {
        usedWorkouts.add(w.id);
        out.set(s.id, { date: s.session_date, workoutId: w.id });
      }
      continue;
    }
    const c = freeCardio(s.session_date, s.activity);
    if (c) {
      usedCardio.add(c.id);
      out.set(s.id, { date: s.session_date, cardioId: c.id });
    }
  }
  for (const s of sessions) {
    if (out.has(s.id) || s.activity === "strength") continue;
    for (const d of [addDays(s.session_date, 1), addDays(s.session_date, -1)]) {
      // a neighbouring day's own open session of the same kind keeps its cardio
      const c = freeCardio(d, s.activity);
      if (!c) continue;
      const ownOpen = sessions.some((o) => o.session_date === d && !out.has(o.id) && o.activity !== "strength" && (CARDIO_MATCH[o.activity] ?? [c.activity]).includes(c.activity));
      if (ownOpen) continue;
      usedCardio.add(c.id);
      out.set(s.id, { date: d, cardioId: c.id });
      break;
    }
  }
  return out;
}

/** Planned sessions of the last `days` days (before today) that were not done. */
export function missedSessions<S extends SessionLike>(today: string, data: Omit<ScheduleData, "sessions"> & { sessions: S[] }, days = 7): S[] {
  const done = matchSessions(data);
  const from = addDays(today, -days);
  return data.sessions.filter((s) => s.activity !== "rest" && s.session_date < today && s.session_date >= from && !done.has(s.id));
}

export function scheduleFor(
  date: string,
  data: ScheduleData,
  matched: ReturnType<typeof matchSessions> = matchSessions(data),
): ScheduleItem[] {
  const wd = weekdayOf(date);
  const workouts = data.workouts.filter((w) => w.workout_date === date);
  const cardio = data.cardio.filter((c) => c.session_date === date);
  const items: ScheduleItem[] = [];
  const usedWorkouts = new Set<string>();
  const usedCardio = new Set<string>();

  for (const p of data.plans.filter((p) => p.schedule_days.includes(wd))) {
    const w = workouts.find((x) => x.plan_id === p.id);
    if (w) usedWorkouts.add(w.id);
    items.push({ kind: "plan", id: p.id, name: p.name, exercises: p.exercises.length, status: w ? (w.finished_at ? "done" : "active") : "open", workoutId: w?.id ?? null });
  }
  for (const t of data.templates.filter((t) => t.auto_days.includes(wd) && t.auto_from <= date)) {
    const c = cardio.find((x) => x.template_id === t.id);
    if (c) usedCardio.add(c.id);
    items.push({ kind: "routine", id: t.id, name: t.name, minutes: t.duration_min, status: c ? "done" : "open" });
  }
  for (const p of (data.sessions ?? []).filter((x) => x.session_date === date)) {
    const base = { kind: "session" as const, id: p.id, name: p.title, activity: p.activity, minutes: p.duration_min, distanceKm: p.distance_km, intensity: p.intensity };
    if (p.activity === "rest") {
      items.push({ ...base, status: "rest" });
      continue;
    }
    const m = matched.get(p.id);
    if (m?.cardioId && m.date === date) usedCardio.add(m.cardioId);
    if (m?.workoutId) usedWorkouts.add(m.workoutId);
    if (m && m.date !== date) {
      items.push({ ...base, status: "done", doneOn: m.date });
      continue;
    }
    const done = !!m;
    items.push({ ...base, status: done ? "done" : "open" });
  }
  // done but not planned (e.g. an extra session, or a plan without weekdays)
  for (const w of workouts.filter((w) => !usedWorkouts.has(w.id)))
    items.push({ kind: "workout", id: w.id, name: w.name, status: w.finished_at ? "done" : "active" });
  for (const c of cardio.filter((c) => !usedCardio.has(c.id)))
    items.push({ kind: "cardio", id: c.id, name: c.sport_name ?? c.notes, activity: c.activity, minutes: c.duration_min, status: "done" });
  return items;
}

/** Planned strength days and planned sessions from `from` to `to` (no rest days, no routines) and how many are done. */
export function planProgress(from: string, to: string, data: ScheduleData): { planned: number; done: number } {
  const matched = matchSessions(data);
  let planned = 0;
  let done = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const it of scheduleFor(d, data, matched)) {
      if (it.kind === "plan" || (it.kind === "session" && it.status !== "rest")) {
        planned++;
        if (it.status === "done") done++;
      }
    }
  }
  return { planned, done };
}
