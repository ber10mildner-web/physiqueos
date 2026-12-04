import { describe, expect, it } from "vitest";
import de from "@/lib/i18n/de";
import en from "@/lib/i18n/en";
import { buildDigest, digestWeekStart, type DigestInput } from "./digest";

const week: DigestInput = {
  monday: "2026-11-23",
  sunday: "2026-11-29",
  loggedDays: 6,
  avgKcal: 2148.6,
  avgTarget: 2200,
  avgProtein: 164.6,
  proteinGoal: 170,
  avgFiber: 27.9,
  fiberGoal: 30,
  weightChange: -0.43,
  workouts: 4,
  cardioSessions: 2,
  verdict: "on_track",
};

describe("weekly digest", () => {
  it("is about the week ending today on Sunday and the last full week otherwise", () => {
    expect(digestWeekStart("2026-11-29")).toBe("2026-11-23"); // Sunday
    expect(digestWeekStart("2026-11-30")).toBe("2026-11-23"); // Monday after
    expect(digestWeekStart("2026-11-26")).toBe("2026-11-16"); // Thursday: last complete week
  });

  it("summarises calories, protein, fibre, weight trend and training against the goals", () => {
    const d = buildDigest(week, de, "de");
    expect(d.title).toBe(de.weekly.pushTitle);
    expect(d.body).toBe("Ø 2.149 kcal · 165 g Eiweiß · −0,4 kg · 4× Gym");
    expect(d.lines).toEqual([
      "Kalorien: Ø 2.149 kcal (Ziel 2.200 kcal) · 6 von 7 Tagen eingetragen",
      "Eiweiß: Ø 165 g (Ziel 170 g)",
      "Ballaststoffe: Ø 28 g (Ziel 30 g)",
      "Gewicht: −0,4 kg (7-Tage-Schnitt)",
      "Training: 4× Gym, 2× Cardio",
    ]);
    expect(d.verdict).toBe(de.checkin.verdict.on_track);
  });

  it("says plainly when data is missing instead of inventing numbers", () => {
    const d = buildDigest({ ...week, avgFiber: null, avgTarget: null, weightChange: null, workouts: 0, cardioSessions: 0, verdict: null }, en, "en");
    expect(d.lines).toContain("Weight: not enough weigh-ins");
    expect(d.lines.some((l) => l.startsWith("Fibre"))).toBe(false);
    expect(d.lines[0]).toBe("Calories: Ø 2,149 kcal · 6 of 7 days logged");
    expect(d.verdict).toBeNull();
  });

  it("adds plan adherence when sessions were planned", () => {
    const d = buildDigest({ ...week, plan: { planned: 5, done: 4 } }, de, "de");
    expect(d.lines.at(-1)).toBe("Plan: 4 von 5 geplanten Einheiten geschafft");
    expect(d.body).toBe("Ø 2.149 kcal · 165 g Eiweiß · −0,4 kg · 4× Gym · Plan 4/5");
    expect(buildDigest({ ...week, plan: { planned: 0, done: 0 } }, de, "de").lines.some((l) => l.startsWith("Plan"))).toBe(false);
  });

  it("has a friendly empty message for a week without any entries", () => {
    const d = buildDigest({ ...week, loggedDays: 0, avgKcal: null, avgProtein: null, avgFiber: null, weightChange: null, workouts: 0, cardioSessions: 0 }, de, "de");
    expect(d.lines).toEqual([]);
    expect(d.body).toBe(de.weekly.empty);
  });
});
