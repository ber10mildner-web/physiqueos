import "server-only";
import { getExerciseSets } from "@/lib/data/training";
import type { Ctx } from "@/lib/data/core";
import { bestRepsByWeight, records, strengthHistory, type Records, type StrengthHistory, type WeightBest } from "./calc";

type HintSet = { reps: number; weight_kg: number; is_warmup: boolean };

export interface ExerciseHint {
  exerciseId: string;
  lastDate: string | null;
  lastSets: HintSet[];
  /** The last few sessions (newest first), for progression and stall detection. */
  sessions: HintSet[][];
  records: Records;
  /** Best set per earlier session (oldest first, last 12), for the strength chart. */
  history: StrengthHistory;
  /** Most reps at each weight in earlier sessions, to spot "more reps than ever at this weight". */
  bestReps: WeightBest[];
}

/** "Last time" sets and all-time records of an exercise, ignoring the given (current) workout. */
export async function exerciseHint(exerciseId: string, excludeWorkoutId?: string, ctx?: Ctx): Promise<ExerciseHint> {
  const all = (await getExerciseSets(exerciseId, 300, ctx)).filter((s) => s.workout_id !== excludeWorkoutId);
  const workoutIds = [...new Set(all.map((s) => s.workout_id))].slice(0, 4);
  const sessions = workoutIds.map((id) =>
    all
      .filter((s) => s.workout_id === id)
      .sort((a, b) => a.position - b.position)
      .map((s) => ({ reps: s.reps, weight_kg: s.weight_kg, is_warmup: s.is_warmup })),
  );
  return { exerciseId, lastDate: all[0]?.workout_date ?? null, lastSets: sessions[0] ?? [], sessions, records: records(all), history: last12(strengthHistory(all)), bestReps: bestRepsByWeight(all) };
}

function last12(h: StrengthHistory): StrengthHistory {
  return { ...h, points: h.points.slice(-12) };
}
