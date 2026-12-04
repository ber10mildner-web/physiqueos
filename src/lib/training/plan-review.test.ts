import { describe, expect, it } from "vitest";
import { planReview } from "./plan-review";

// 2026-11-23 is a Monday, 2026-11-29 the Sunday
const s = (id: string, session_date: string, activity: string, title: string, duration_min: number | null, distance_km: number | null, intensity: string | null = null) => ({
  id,
  session_date,
  activity,
  title,
  duration_min,
  distance_km,
  intensity,
});
const data = {
  plans: [{ id: "push", name: "Push", schedule_days: [1, 4], exercises: [1, 2] }],
  templates: [{ id: "walk", name: "Incline Walk", duration_min: 30, auto_days: [3], auto_from: "2026-11-01" }],
  workouts: [
    { id: "w1", plan_id: "push", name: "Push", workout_date: "2026-11-23", started_at: "2026-11-23T17:00:00Z", finished_at: "2026-11-23T18:05:00Z" },
    { id: "w2", plan_id: null, name: "Beine extra", workout_date: "2026-11-28", started_at: "2026-11-28T10:00:00Z", finished_at: "2026-11-28T11:00:00Z" },
  ],
  cardio: [
    { id: "c1", session_date: "2026-11-24", template_id: null, activity: "run", duration_min: 47, distance_km: 8.2, notes: null },
    { id: "c2", session_date: "2026-11-25", template_id: "walk", activity: "walk", duration_min: 30, distance_km: 2.5, notes: "Incline Walk" },
    { id: "c3", session_date: "2026-11-25", template_id: null, activity: "swim", duration_min: 30, distance_km: 1, notes: "Schwimmen" },
    { id: "c4", session_date: "2026-11-28", template_id: null, activity: "run", duration_min: 40, distance_km: 7, notes: null },
  ],
  sessions: [
    s("s1", "2026-11-24", "run", "Lockerer Dauerlauf", 45, 8, "easy"),
    s("s2", "2026-11-27", "run", "Intervalle 6x800 m", 50, 9, "hard"),
    s("s3", "2026-11-29", "run", "Langer Lauf", 90, 15, "easy"),
    s("s4", "2026-11-26", "rest", "Ruhetag", null, null),
  ],
};

describe("planReview", () => {
  const r = planReview("2026-11-23", "2026-11-29", "2026-11-29", data);

  it("compares every planned item with what was done", () => {
    expect(r.items.map((i) => [i.date, i.id, i.status, i.doneOn])).toEqual([
      ["2026-11-23", "push", "done", "2026-11-23"],
      ["2026-11-24", "s1", "done", "2026-11-24"],
      // Thursday push was not trained
      ["2026-11-26", "push", "missed", null],
      // the intervals were run a day later
      ["2026-11-27", "s2", "moved", "2026-11-28"],
      // Sunday is today: still open
      ["2026-11-29", "s3", "open", null],
    ]);
    expect(r.items[0].actual).toEqual({ kind: "workout", id: "w1", minutes: 65, km: null });
    expect(r.items[1].actual).toEqual({ kind: "cardio", id: "c1", minutes: 47, km: 8.2 });
  });

  it("lists unplanned training but not routine cardio", () => {
    expect(r.extras.map((e) => e.id)).toEqual(["c3", "w2"]);
  });

  it("sums up the week", () => {
    expect(r.totals).toEqual({ planned: 5, done: 2, moved: 1, missed: 1, open: 1, extra: 2, adherence: 75, plannedKm: 32, actualKm: 18.7, plannedMin: 185, actualMin: 152 });
  });

  it("marks today's open sessions as missed once the week is over", () => {
    const later = planReview("2026-11-23", "2026-11-29", "2026-11-30", data);
    expect(later.items.at(-1)?.status).toBe("missed");
    expect(later.totals.adherence).toBe(60);
  });

  it("counts a strength day as moved or swapped when trained a day later or with another workout", () => {
    const r2 = planReview("2026-11-23", "2026-11-29", "2026-11-30", {
      ...data,
      workouts: [
        ...data.workouts,
        { id: "w3", plan_id: "push", name: "Push", workout_date: "2026-11-27", started_at: "2026-11-27T17:00:00Z", finished_at: "2026-11-27T18:00:00Z" },
      ],
    });
    const thu = r2.items.find((i) => i.kind === "plan" && i.date === "2026-11-26");
    expect([thu?.status, thu?.doneOn, thu?.actual?.id]).toEqual(["moved", "2026-11-27", "w3"]);
    const swapped = planReview("2026-11-23", "2026-11-29", "2026-11-30", {
      ...data,
      workouts: [{ id: "w4", plan_id: null, name: "Oberkörper", workout_date: "2026-11-23", started_at: "2026-11-23T17:00:00Z", finished_at: "2026-11-23T18:00:00Z" }],
    });
    expect(swapped.items[0]).toMatchObject({ id: "push", status: "done", doneOn: "2026-11-23" });
    expect(swapped.extras.some((e) => e.id === "w4")).toBe(false);
  });

  it("has no adherence before anything was due", () => {
    expect(planReview("2026-11-23", "2026-11-29", "2026-11-23", { ...data, workouts: [], cardio: [] }).totals.adherence).toBeNull();
  });
});
