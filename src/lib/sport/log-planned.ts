/**
 * A planned session as a cardio entry ("Erledigt eintragen"). Pure (tested).
 * Strength and rest days are not cardio and return null.
 */
import type { PlannedSession } from "./index";
import type { CardioActivity } from "@/lib/data/types";

const ACTIVITY: Partial<Record<PlannedSession["activity"], CardioActivity>> = {
  run: "run",
  bike: "bike",
  swim: "swim",
  walk: "walk",
  row: "row",
  hike: "hike",
  race: "run",
  mobility: "other",
  other: "other",
};
/** Planned intensity as effort 1–10 (feeds the training load of the recovery light). */
const EFFORT = { easy: 4, moderate: 6, hard: 8, race: 9 } as const;

export function plannedAsCardio(
  s: Pick<PlannedSession, "activity" | "title" | "intensity" | "duration_min" | "distance_km">,
  date: string,
  actual: { duration_min?: number | null; distance_km?: number | null } = {},
) {
  const activity = ACTIVITY[s.activity];
  const duration = actual.duration_min ?? s.duration_min;
  if (!activity || !duration || duration <= 0) return null;
  return {
    date,
    activity,
    duration_min: duration,
    distance_km: actual.distance_km !== undefined ? actual.distance_km : s.distance_km,
    effort: s.intensity ? EFFORT[s.intensity] : null,
    notes: s.title,
  };
}
