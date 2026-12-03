import { describe, expect, it } from "vitest";
import { plannedAsCardio } from "./log-planned";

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
