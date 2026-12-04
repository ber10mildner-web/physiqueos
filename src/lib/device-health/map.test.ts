import { describe, expect, it } from "vitest";
import { buildPayload, dayOf, isDuplicateWorkout, mapWorkout, mergeDay, sleepByDay, type RawDeviceData } from "./map";

const TZ = "Europe/Berlin";
const empty: RawDeviceData = { steps: [], activeKcal: [], basalKcal: [], sleep: [], restingHr: [], hrv: [], weight: [], workouts: [] };

describe("device health mapping", () => {
  it("puts timestamps on the right calendar day in the user's time zone", () => {
    expect(dayOf("2026-12-03T23:30:00Z", TZ)).toBe("2026-12-04");
    expect(dayOf("2026-12-03T22:59:00Z", TZ)).toBe("2026-12-03");
    expect(dayOf("kaputt", TZ)).toBeNull();
  });

  it("counts sleep on the wake-up day, only asleep stages, and one source per night", () => {
    const night = [
      { value: 0, startDate: "2026-12-02T22:00:00Z", endDate: "2026-12-03T02:00:00Z", sleepState: "deep", sourceId: "watch" },
      { value: 0, startDate: "2026-12-03T02:00:00Z", endDate: "2026-12-03T02:30:00Z", sleepState: "awake", sourceId: "watch" },
      { value: 0, startDate: "2026-12-03T02:30:00Z", endDate: "2026-12-03T05:30:00Z", sleepState: "rem", sourceId: "watch" },
      // The phone guessed a shorter night: must not be added on top.
      { value: 0, startDate: "2026-12-02T23:00:00Z", endDate: "2026-12-03T05:00:00Z", sleepState: "asleep", sourceId: "phone" },
      { value: 0, startDate: "2026-12-02T21:30:00Z", endDate: "2026-12-03T06:00:00Z", sleepState: "inBed", sourceId: "watch" },
    ];
    expect(sleepByDay(night, TZ).get("2026-12-03")).toBe(420);
  });

  it("builds one row per day, drops implausible values and today's partial resting energy", () => {
    const p = buildPayload(
      "ios",
      {
        ...empty,
        steps: [
          { startDate: "2026-12-02T23:00:00Z", value: 8421.6 },
          { startDate: "2026-12-03T23:00:00Z", value: 1200 },
        ],
        activeKcal: [{ startDate: "2026-12-02T23:00:00Z", value: 512.4 }],
        basalKcal: [
          { startDate: "2026-12-02T23:00:00Z", value: 1780 },
          { startDate: "2026-12-03T23:00:00Z", value: 600 },
        ],
        restingHr: [
          { value: 50, startDate: "2026-12-03T06:00:00Z", endDate: "2026-12-03T06:00:00Z" },
          { value: 54, startDate: "2026-12-03T18:00:00Z", endDate: "2026-12-03T18:00:00Z" },
          { value: 400, startDate: "2026-12-04T06:00:00Z", endDate: "2026-12-04T06:00:00Z" },
        ],
        weight: [
          { value: 80.4, startDate: "2026-12-03T06:00:00Z", endDate: "2026-12-03T06:00:00Z" },
          { value: 80.1, startDate: "2026-12-03T20:00:00Z", endDate: "2026-12-03T20:00:00Z" },
        ],
      },
      "2026-12-04",
      TZ,
    );
    expect(p.platform).toBe("ios");
    expect(p.days).toEqual([
      { date: "2026-12-03", steps: 8422, active_kcal: 512, bmr_kcal: 1780, resting_hr: 52 },
      { date: "2026-12-04", steps: 1200 },
    ]);
    expect(p.weights).toEqual([{ date: "2026-12-03", weight_kg: 80.1 }]);
  });

  it("maps cardio workouts and skips strength, yoga and tiny sessions", () => {
    const base = { startDate: "2026-12-03T17:00:00Z", duration: 1800, platformId: "uuid-1" };
    expect(mapWorkout({ ...base, workoutType: "running", totalDistance: 5012, totalEnergyBurned: 350.6, sourceName: "Apple Watch" }, TZ)).toEqual({
      date: "2026-12-03",
      activity: "run",
      duration_min: 30,
      distance_km: 5.01,
      kcal: 351,
      notes: "Apple Watch",
      source_id: "uuid-1",
    });
    expect(mapWorkout({ ...base, workoutType: "bikingStationary" }, TZ)?.activity).toBe("bike");
    expect(mapWorkout({ ...base, workoutType: "rowingMachine" }, TZ)?.activity).toBe("row");
    expect(mapWorkout({ ...base, workoutType: "soccer" }, TZ)?.activity).toBe("other");
    expect(mapWorkout({ ...base, workoutType: "traditionalStrengthTraining" }, TZ)).toBeNull();
    expect(mapWorkout({ ...base, workoutType: "yoga" }, TZ)).toBeNull();
    expect(mapWorkout({ ...base, workoutType: "running", duration: 30 }, TZ)).toBeNull();
  });
});

describe("device health merging", () => {
  it("fills only gaps in rows from other sources and keeps their label", () => {
    const garmin = { source: "garmin", steps: 9000, sleep_minutes: null, resting_hr: 51 };
    expect(mergeDay(garmin, { date: "2026-12-03", steps: 9500, sleep_minutes: 420, resting_hr: 53 }, "apple_health")).toEqual({ values: { sleep_minutes: 420 }, source: "garmin" });
    expect(mergeDay({ source: "manual", steps: 5000 }, { date: "2026-12-03", steps: 6000 }, "health_connect")).toBeNull();
  });

  it("updates its own rows and creates new ones", () => {
    expect(mergeDay({ source: "apple_health", steps: 5000 }, { date: "2026-12-03", steps: 8000 }, "apple_health")).toEqual({ values: { steps: 8000 }, source: "apple_health" });
    expect(mergeDay({ source: "apple_health", steps: 8000 }, { date: "2026-12-03", steps: 8000 }, "apple_health")).toBeNull();
    expect(mergeDay(null, { date: "2026-12-03", steps: 8000, hrv_ms: 45 }, "health_connect")).toEqual({ values: { steps: 8000, hrv_ms: 45 }, source: "health_connect" });
  });

  it("recognises a workout that already came in through Garmin", () => {
    const w = { date: "2026-12-03", activity: "run" as const, duration_min: 31, distance_km: 5, kcal: 350, notes: null, source_id: "x" };
    const garminRun = { session_date: "2026-12-03", activity: "run", duration_min: 30.2, source: "garmin", source_id: "123" };
    expect(isDuplicateWorkout(w, [garminRun], "apple_health")).toBe(true);
    expect(isDuplicateWorkout(w, [{ ...garminRun, duration_min: 60 }], "apple_health")).toBe(false);
    expect(isDuplicateWorkout(w, [{ ...garminRun, session_date: "2026-12-02" }], "apple_health")).toBe(false);
    expect(isDuplicateWorkout(w, [{ ...garminRun, activity: "bike" }], "apple_health")).toBe(false);
  });
});
