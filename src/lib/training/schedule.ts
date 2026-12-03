/**
 * What is planned on a day: strength plans scheduled on that weekday and cardio
 * routines that repeat on it, plus whatever was actually done. Pure (tested).
 */
import { weekdayOf } from "@/lib/dates";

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
  /** A session from the training plan (e.g. written by Claude); done once a matching workout or cardio is logged that day. */
  | { kind: "session"; id: string; name: string; activity: string; minutes: number | null; distanceKm: number | null; intensity: string | null; status: "open" | "done" | "rest" };

export function scheduleFor(
  date: string,
  data: { plans: PlanLike[]; templates: TemplateLike[]; workouts: WorkoutLike[]; cardio: CardioLike[]; sessions?: SessionLike[] },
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
    let done = false;
    if (p.activity === "strength") {
      const w = workouts.find((x) => x.finished_at && !usedWorkouts.has(x.id));
      if (w) {
        usedWorkouts.add(w.id);
        done = true;
      }
    } else {
      const fits = CARDIO_MATCH[p.activity];
      const c = cardio.find((x) => !usedCardio.has(x.id) && (!fits || fits.includes(x.activity)));
      if (c) {
        usedCardio.add(c.id);
        done = true;
      }
    }
    items.push({ ...base, status: done ? "done" : "open" });
  }
  // done but not planned (e.g. an extra session, or a plan without weekdays)
  for (const w of workouts.filter((w) => !usedWorkouts.has(w.id)))
    items.push({ kind: "workout", id: w.id, name: w.name, status: w.finished_at ? "done" : "active" });
  for (const c of cardio.filter((c) => !usedCardio.has(c.id)))
    items.push({ kind: "cardio", id: c.id, name: c.notes, activity: c.activity, minutes: c.duration_min, status: "done" });
  return items;
}
