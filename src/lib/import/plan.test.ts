import { describe, expect, it } from "vitest";
import { appSlug, planDayTotals, planWeights, summarizeDates } from "./plan";

describe("planWeights", () => {
  it("keeps existing days unless overwrite, last row per date wins", () => {
    const rows = [
      { date: "2026-01-02", weight_kg: 80.123 },
      { date: "2026-01-01", weight_kg: 81 },
      { date: "2026-01-02", weight_kg: 79.9 },
    ];
    expect(planWeights(rows, new Set(["2026-01-01"]), false)).toEqual({ write: [{ date: "2026-01-02", weight_kg: 79.9 }], skipped: ["2026-01-01"] });
    expect(planWeights(rows, new Set(["2026-01-01"]), true).write).toHaveLength(2);
  });
});

describe("planDayTotals", () => {
  it("skips logged days and rows without kcal, defaults the meal", () => {
    const res = planDayTotals(
      [
        { date: "2026-01-01", nutrients: { energy_kcal: 2100, protein_g: 140 } },
        { date: "2026-01-02", nutrients: { energy_kcal: 1900 } },
        { date: "2026-01-03", nutrients: { protein_g: 50 } },
        { date: "2026-01-04", meal: "lunch", nutrients: { energy_kcal: 700, fiber_g: -1 } },
      ],
      new Set(["2026-01-02"]),
    );
    expect(res.write).toEqual([
      { date: "2026-01-01", meal: "snack", nutrients: { energy_kcal: 2100, protein_g: 140 } },
      { date: "2026-01-04", meal: "lunch", nutrients: { energy_kcal: 700 } },
    ]);
    expect(res.skippedLoggedDays).toEqual(["2026-01-02"]);
    expect(res.emptyRows).toEqual(["2026-01-03"]);
  });
});

describe("helpers", () => {
  it("slugs app names and shortens date lists", () => {
    expect(appSlug("Lose It!")).toBe("lose-it");
    expect(summarizeDates(["b", "a", "a"], 5)).toEqual(["a", "b"]);
    expect(summarizeDates(["1", "2", "3"], 2)).toEqual(["1", "2", "… and 1 more"]);
  });
});
