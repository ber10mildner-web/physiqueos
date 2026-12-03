import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { computeRecovery, type HealthLike } from "./recovery";

const today = "2026-12-03";
const day = (n: number, v: Partial<HealthLike>): HealthLike => ({ entry_date: addDays(today, -n), sleep_score: null, sleep_minutes: null, resting_hr: null, hrv_ms: null, body_battery: null, ...v });
const baseline = Array.from({ length: 14 }, (_, i) => day(i + 1, { resting_hr: 50, hrv_ms: 60, sleep_score: 80 }));

describe("recovery", () => {
  it("is null without data", () => {
    expect(computeRecovery(today, [], [])).toBeNull();
  });

  it("is green when everything is at the usual level", () => {
    const r = computeRecovery(today, [day(0, { sleep_score: 82, resting_hr: 50, hrv_ms: 62, body_battery: 80 }), ...baseline], []);
    expect(r?.level).toBe("green");
    expect(r?.signals.map((s) => s.key)).toEqual(["sleep", "resting_hr", "hrv", "body_battery"]);
  });

  it("turns red with bad sleep, a raised pulse and low HRV", () => {
    const r = computeRecovery(today, [day(0, { sleep_score: 50, resting_hr: 58, hrv_ms: 48 }), ...baseline], []);
    expect(r?.level).toBe("red");
  });

  it("flags a training load spike", () => {
    const sessions = [
      ...[10, 14, 18, 22, 26].map((n) => ({ date: addDays(today, -n), minutes: 45, effort: 6 })),
      ...[1, 2, 3, 4, 5].map((n) => ({ date: addDays(today, -n), minutes: 90, effort: 8 })),
    ];
    const r = computeRecovery(today, [], sessions);
    expect(r?.signals.find((s) => s.key === "load")?.status).toBe("bad");
    expect(r?.signals.find((s) => s.key === "streak")).toBeTruthy();
    expect(r?.level).toBe("yellow");
  });
});
