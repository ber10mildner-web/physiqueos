"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getToday, requireUser } from "@/lib/auth";
import { deletePlannedSessions, getPlannedSession, movePlannedSession, updatePlannedSession } from "@/lib/data/sport";
import { plannedAsCardio, plannedAsWorkout } from "@/lib/sport/log-planned";
import { weekdayOf } from "@/lib/dates";
import { getI18n } from "@/lib/i18n/server";
import {
  addCardio,
  addSet,
  archivePlan,
  createExercise,
  deleteCardio,
  deleteSet,
  deleteWorkout,
  finishWorkout,
  listPlans,
  rateTraining,
  setCardioMachine,
  getCardio,
  savePlan,
  setWorkoutTimes,
  setExerciseNote,
  saveCardioTemplate,
  archiveCardioTemplate,
  listCardioTemplates,
  logCardioTemplate,
  startWorkout,
  updateSet,
  type MachineData,
} from "@/lib/data/training";
import { exerciseHint, type ExerciseHint } from "@/lib/training/hints";
import type { Exercise, TrainingRating } from "@/lib/data/types";
import { PHOTO_BUCKET } from "@/lib/data";

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const done = () => revalidatePath("/training", "layout");

export async function startWorkoutAction(planId: string | null) {
  const ctx = await requireUser();
  const { t } = await getI18n();
  const plan = planId ? (await listPlans(ctx)).find((p) => p.id === planId) : null;
  const res = await startWorkout({ planId: plan?.id ?? null, date: await getToday(), name: plan?.name ?? t.training.startEmpty }, ctx);
  if (!res.ok) return res;
  done();
  redirect(`/training/workout/${res.id}`);
}

export async function addSetAction(input: { workoutId: string; exerciseId: string; reps: number; weight_kg: number; is_warmup: boolean }): Promise<R<{ id: string }>> {
  const res = await addSet(input, await requireUser());
  if (res.ok) done();
  return res;
}

export async function updateSetAction(id: string, input: { reps: number; weight_kg: number; is_warmup: boolean }): Promise<R> {
  const res = await updateSet(id, input, await requireUser());
  if (res.ok) done();
  return res;
}

export async function deleteSetAction(id: string): Promise<R> {
  const res = await deleteSet(id, await requireUser());
  if (res.ok) done();
  return res;
}

export async function finishWorkoutAction(id: string, rating: TrainingRating | null) {
  const ctx = await requireUser();
  if (rating) {
    const r = await rateTraining("workout", id, rating, ctx);
    if (!r.ok) return r;
  }
  const res = await finishWorkout(id, ctx);
  if (!res.ok) return res;
  done();
  redirect("/training");
}

export async function deleteWorkoutAction(id: string) {
  const res = await deleteWorkout(id, await requireUser());
  if (!res.ok) return res;
  done();
  redirect("/training");
}

export async function hintAction(exerciseId: string, workoutId: string): Promise<ExerciseHint> {
  return exerciseHint(exerciseId, workoutId, await requireUser());
}

export async function createExerciseAction(input: { name: string; muscle_group: string; equipment: string }): Promise<R<{ exercise: Exercise }>> {
  const res = await createExercise(input, await requireUser());
  if (!res.ok) return res;
  done();
  return {
    ok: true,
    exercise: { id: res.id, user_id: "me", name_de: input.name.trim(), name_en: input.name.trim(), muscle_group: input.muscle_group, equipment: input.equipment } as Exercise,
  };
}

export async function savePlanAction(input: {
  id?: string;
  name: string;
  schedule_days?: number[];
  exercises: { exercise_id: string; target_sets: number; rep_min: number; rep_max: number }[];
}): Promise<R<{ id: string }>> {
  const res = await savePlan(input, await requireUser());
  if (res.ok) done();
  return res;
}

export async function archivePlanAction(id: string) {
  const res = await archivePlan(id, await requireUser());
  if (!res.ok) return res;
  done();
  redirect("/training");
}

export async function setWorkoutTimesAction(id: string, input: { started_at: string; finished_at: string | null }): Promise<R> {
  const res = await setWorkoutTimes(id, input, await requireUser());
  if (res.ok) done();
  return res;
}

export async function setExerciseNoteAction(input: { workoutId: string; exerciseId: string; feeling: number | null; note: string | null }): Promise<R> {
  const res = await setExerciseNote(input, await requireUser());
  if (res.ok) done();
  return res;
}

export async function saveCardioTemplateAction(input: {
  id?: string;
  name: string;
  activity: string;
  duration_min: number;
  distance_km: number | null;
  avg_hr: number | null;
  kcal: number | null;
  incline_pct: number | null;
  speed_kmh: number | null;
  effort: number | null;
  auto_days: number[];
}): Promise<R<{ id: string }>> {
  const res = await saveCardioTemplate({ ...(input as Parameters<typeof saveCardioTemplate>[0]), today: await getToday() }, await requireUser());
  if (res.ok) done();
  return res;
}

export async function archiveCardioTemplateAction(id: string): Promise<R> {
  const res = await archiveCardioTemplate(id, await requireUser());
  if (res.ok) done();
  return res;
}

/** One tap: logs the template for today. */
export async function logCardioTemplateAction(id: string): Promise<R> {
  const ctx = await requireUser();
  const t = (await listCardioTemplates(ctx)).find((x) => x.id === id);
  if (!t) return { ok: false, error: "not_found" };
  const res = await logCardioTemplate(t, await getToday(), ctx);
  if (res.ok) done();
  return res;
}

export async function addCardioAction(input: {
  date: string;
  activity: string;
  /** Own sport, e.g. "Volleyball". */
  sport_name?: string | null;
  duration_min: number;
  distance_km: number | null;
  avg_hr: number | null;
  kcal: number | null;
  incline_pct?: number | null;
  speed_kmh?: number | null;
}): Promise<R> {
  const res = await addCardio(input as Parameters<typeof addCardio>[0], await requireUser());
  if (res.ok) done();
  return res;
}

export async function deleteCardioAction(id: string): Promise<R> {
  const res = await deleteCardio(id, await requireUser());
  if (res.ok) done();
  return res;
}

export async function rateTrainingAction(kind: "workout" | "cardio", id: string, rating: TrainingRating): Promise<R> {
  const res = await rateTraining(kind, id, rating, await requireUser());
  if (res.ok) done();
  return res;
}

export async function saveMachineAction(
  id: string,
  input: Partial<MachineData>,
): Promise<R> {
  const res = await setCardioMachine(id, input, await requireUser());
  if (res.ok) done();
  return res;
}

/** Called after the browser uploaded the display photo; replaces an older photo. */
export async function setMachinePhotoAction(id: string, path: string): Promise<R> {
  const ctx = await requireUser();
  const old = await getCardio(id, ctx);
  if (!old) return { ok: false, error: "not_found" };
  const res = await setCardioMachine(id, { machine_photo_path: path }, ctx);
  if (!res.ok) {
    await ctx.supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return res;
  }
  if (old.machine_photo_path && old.machine_photo_path !== path) await ctx.supabase.storage.from(PHOTO_BUCKET).remove([old.machine_photo_path]);
  done();
  return { ok: true };
}

export async function deletePlannedSessionAction(id: string) {
  const res = await deletePlannedSessions({ ids: [id] }, await requireUser());
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/** Moves a planned session to another day (missed run to today, today's run to tomorrow). */
export async function movePlannedSessionAction(id: string, date: string) {
  const res = await movePlannedSession(id, date, await requireUser());
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/** "Bearbeiten": changes a planned session's day, title, duration, intensity or notes. */
export async function updatePlannedSessionAction(id: string, patch: Parameters<typeof updatePlannedSession>[1]) {
  const res = await updatePlannedSession(id, patch, await requireUser());
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/** "Erledigt eintragen": logs a planned session as cardio with the planned (or corrected) values. */
export async function logPlannedSessionAction(id: string, actual: { duration_min?: number | null; distance_km?: number | null }) {
  const ctx = await requireUser();
  const s = await getPlannedSession(id, ctx);
  if (!s) return { ok: false as const, error: "not_found" };
  const today = await getToday();
  const entry = plannedAsCardio(s, s.session_date > today ? today : s.session_date, actual);
  if (!entry) return { ok: false as const, error: "invalid" };
  const res = await addCardio(entry, ctx);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/** "Erledigt" on a planned gym session: saves it as a finished workout (without sets) on its day. */
export async function completePlannedStrengthAction(id: string) {
  const ctx = await requireUser();
  const s = await getPlannedSession(id, ctx);
  if (!s) return { ok: false as const, error: "not_found" };
  const today = await getToday();
  const w = plannedAsWorkout(s, s.session_date > today ? today : s.session_date, today);
  if (!w) return { ok: false as const, error: "invalid" };
  const { error } = await ctx.supabase.from("workouts").insert({ user_id: ctx.userId, plan_id: null, ...w });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/**
 * "Training starten" on a planned gym session: starts a workout today named like the session
 * (moved to today first if it was planned for another day). Uses the user's own training plan
 * of the same name for its exercises, unless that plan is already scheduled for today on its own.
 */
export async function startPlannedStrengthAction(id: string) {
  const ctx = await requireUser();
  const s = await getPlannedSession(id, ctx);
  if (!s || s.activity !== "strength") return { ok: false as const, error: "not_found" };
  const today = await getToday();
  if (s.session_date !== today) {
    const moved = await movePlannedSession(id, today, ctx);
    if (!moved.ok) return moved;
  }
  const name = s.title.trim().toLowerCase();
  const plan = (await listPlans(ctx)).find((p) => p.name.trim().toLowerCase() === name && !p.schedule_days.includes(weekdayOf(today)));
  const res = await startWorkout({ planId: plan?.id ?? null, date: today, name: s.title.slice(0, 100) }, ctx);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  redirect(`/training/workout/${res.id}`);
}
