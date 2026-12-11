import { describe, expect, it } from "vitest";
import { plannedAsCardio, plannedAsWorkout } from "./log-planned";

describe("plannedAsCardio", () => {
  const run = { activity: "run" as const, title: "Intervalle", intensity: "hard" as const, duration_min: 55, distance_km: 9 };
  it("fills the cardio entry from the plan", () => {
    expect(plannedAsCardio(run, "2026-12-03")).toEqual({ date: "2026-12-03", activity: "run", duration_min: 55, distance_km: 9, effort: 8, notes: "Intervalle" });
  });
  it("takes what was actually done", () => {
    expect(plannedAsCardio(run, "2026-12-03", { duration_min: 50, distance_km: null })).toMatchObject({ duration_min: 50, distance_km: null });
  });
  it("skips strength, rest and sessions without a duration", () => {
    expect(plannedAsCardio({ ...run, activity: "strength" }, "2026-12-03")).toBeNull();
    expect(plannedAsCardio({ ...run, activity: "rest" }, "2026-12-03")).toBeNull();
    expect(plannedAsCardio({ ...run, duration_min: null }, "2026-12-03")).toBeNull();
  });
});

describe("plannedAsWorkout", () => {
  const gym = { activity: "strength" as const, title: "Oberkörper", duration_min: 60 };
  const now = new Date("2026-12-11T17:30:00Z");
  it("ends now when done today and starts the planned minutes earlier", () => {
    expect(plannedAsWorkout(gym, "2026-12-11", "2026-12-11", now)).toEqual({
      name: "Oberkörper",
      workout_date: "2026-12-11",
      started_at: "2026-12-11T16:30:00.000Z",
      finished_at: "2026-12-11T17:30:00.000Z",
    });
  });
  it("puts a missed day at noon and makes up no time without planned minutes", () => {
    expect(plannedAsWorkout({ ...gym, duration_min: null }, "2026-12-09", "2026-12-11", now)).toMatchObject({
      workout_date: "2026-12-09",
      started_at: "2026-12-09T12:00:00.000Z",
      finished_at: "2026-12-09T12:00:00.000Z",
    });
  });
  it("is only for strength", () => {
    expect(plannedAsWorkout({ ...gym, activity: "run" }, "2026-12-11", "2026-12-11", now)).toBeNull();
  });
});
