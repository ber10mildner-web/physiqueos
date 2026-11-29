import { describe, expect, it } from "vitest";
import { ageOn, cyclingVo2, estimateCardioKcal, keytelKcalPerMin, rowerWatts, stairWorkKcal, stepsPerMinuteForLevel, treadmillVo2, type KcalInput } from "./cardio-kcal";
import { fieldsFor, machineKind } from "./machine-fields";

const base: KcalInput = {
  activity: "stairs",
  duration_min: 60,
  avg_hr: null,
  kcal: null,
  source: "garmin",
  machine_minutes: null,
  machine_level: null,
  machine_floors: null,
  machine_steps: null,
  machine_kcal: null,
};
const leo = { weight_kg: 80, age: 25, sex: "male" as const };

describe("cardio calories", () => {
  it("computes stair work with the ACSM stepping equation", () => {
    // 60 steps/min, 20 cm: VO2 = 12 + 21.6 + 3.5 = 37.1 ml/kg/min → 80 kg × 60 min × 5 kcal/L
    expect(stairWorkKcal(3600, 60, 80)).toBeCloseTo(890.4, 1);
  });

  it("maps StepMill levels to step rates", () => {
    expect(stepsPerMinuteForLevel(1)).toBe(24);
    expect(stepsPerMinuteForLevel(20)).toBeCloseTo(162);
    expect(stepsPerMinuteForLevel(99)).toBeCloseTo(162);
  });

  it("uses the Keytel heart-rate formula", () => {
    expect(keytelKcalPerMin(150, 80, 25, "male")).toBeCloseTo(14.45, 1);
  });

  it("returns nothing without any source", () => {
    expect(estimateCardioKcal(base, leo)).toBeNull();
  });

  it("combines machine work, Garmin and machine display with weights 3/2/1", () => {
    const e = estimateCardioKcal({ ...base, kcal: 600, machine_steps: 3600, machine_kcal: 1000 }, leo)!;
    expect(e.sources.map((s) => s.kind)).toEqual(["work", "watch", "machine"]);
    expect(e.kcal).toBe(Math.round((890.4 * 3 + 600 * 2 + 1000) / 6));
  });

  it("prefers steps over floors over level and trusts level less", () => {
    const floors = estimateCardioKcal({ ...base, machine_floors: 225 }, leo)!;
    expect(floors.sources[0]).toMatchObject({ note: "floors", weight: 3 });
    const level = estimateCardioKcal({ ...base, machine_level: 6 }, leo)!;
    expect(level.sources[0]).toMatchObject({ note: "level", weight: 1.5 });
  });

  it("falls back to heart rate when there is no watch value", () => {
    const e = estimateCardioKcal({ ...base, avg_hr: 150 }, leo)!;
    expect(e.sources[0].kind).toBe("heart_rate");
    expect(e.kcal).toBe(Math.round(keytelKcalPerMin(150, 80, 25, "male") * 60));
  });

  it("does not compute stair work for other activities", () => {
    const e = estimateCardioKcal({ ...base, activity: "run", kcal: 500, machine_steps: 3000 }, leo)!;
    expect(e.sources.map((s) => s.kind)).toEqual(["watch"]);
  });

  it("computes age on a date", () => {
    expect(ageOn("2000-11-21", "2026-11-20")).toBe(25);
    expect(ageOn("2000-11-20", "2026-11-20")).toBe(26);
    expect(ageOn(null, "2026-11-20")).toBeNull();
  });

  it("uses the ACSM walking equation on an incline treadmill and running above 6.5 km/h", () => {
    // 5 km/h = 83.3 m/min, 10 %: 8.33 + 15 + 3.5 = 26.83 ml/kg/min
    expect(treadmillVo2(5, 10)).toBeCloseTo(26.83, 1);
    // 10 km/h = 166.7 m/min, flat: 33.3 + 3.5
    expect(treadmillVo2(10, 0)).toBeCloseTo(36.83, 1);
    const e = estimateCardioKcal({ ...base, activity: "walk", duration_min: 30, speed_kmh: 5, incline_pct: 10, kcal: 300 }, leo)!;
    expect(e.sources.map((s) => [s.kind, s.note])).toEqual([["work", "speed"], ["watch", undefined]]);
    expect(e.sources[0].kcal).toBe(Math.round((26.83 * 80 * 30 * 5) / 1000));
  });

  it("uses watts on a bike and metres or watts on a rower; resistance alone is not converted", () => {
    expect(cyclingVo2(150, 80)).toBeCloseTo(27.66, 1);
    expect(estimateCardioKcal({ ...base, activity: "bike", duration_min: 40, machine_watts: 150 }, leo)!.sources[0]).toMatchObject({ kind: "work", note: "watts" });
    expect(estimateCardioKcal({ ...base, activity: "bike", duration_min: 40, machine_resistance: 8 }, leo)).toBeNull();
    // 2:00 per 500 m = 0.24 s/m → 2.8 / 0.24³ ≈ 202.5 W
    expect(rowerWatts(5000, 20)).toBeCloseTo(202.5, 0);
    const row = estimateCardioKcal({ ...base, activity: "row", duration_min: 20, machine_meters: 5000 }, leo)!;
    expect(row.sources[0]).toMatchObject({ kind: "work", note: "meters" });
    expect(row.kcal).toBeGreaterThan(220);
    expect(row.kcal).toBeLessThan(280);
  });

  it("asks for the right display values per machine", () => {
    expect(machineKind("stairs")).toBe("stairs");
    expect(fieldsFor("stairs")).toEqual(["machine_level", "machine_minutes", "machine_floors", "machine_steps", "machine_kcal"]);
    expect(fieldsFor("walk")).toEqual(["speed_kmh", "incline_pct", "machine_minutes", "machine_kcal"]);
    expect(fieldsFor("elliptical")).toEqual(["machine_resistance", "machine_minutes", "machine_watts", "machine_kcal"]);
    expect(fieldsFor("row")).toEqual(["machine_minutes", "machine_meters", "machine_watts", "machine_kcal"]);
    expect(fieldsFor("swim")).toEqual(["machine_minutes", "machine_kcal"]);
    for (const a of ["stairs", "run", "bike", "row", "hike", "other"]) expect(fieldsFor(a).at(-1)).toBe("machine_kcal");
  });
});
