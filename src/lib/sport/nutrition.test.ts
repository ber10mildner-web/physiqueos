import { describe, expect, it } from "vitest";
import { extraCarbsForSession, sportMacros } from "./nutrition";

const base = { energy_kcal: 2800, protein_g: 155, carbs_g: 350, fat_g: 80, fiber_g: 39 };

describe("sport nutrition", () => {
  it("keeps gym and general targets", () => {
    expect(sportMacros(base, 75, "gym", "fat_loss")).toEqual(base);
    expect(sportMacros(base, 75, null, null)).toEqual(base);
  });

  it("gives endurance athletes more carbs and less protein at the same calories", () => {
    const e = sportMacros(base, 75, "endurance", "maintain");
    expect(e.energy_kcal).toBe(2800);
    expect(e.protein_g).toBe(120);
    expect(e.carbs_g).toBeGreaterThan(base.carbs_g);
    expect(Math.abs(e.protein_g * 4 + e.carbs_g * 4 + e.fat_g * 9 - 2800)).toBeLessThan(40);
  });

  it("puts hybrid athletes in between", () => {
    const h = sportMacros(base, 75, "hybrid", "fat_loss");
    expect(h.protein_g).toBe(150);
  });

  it("adds carbs for long sessions only", () => {
    expect(extraCarbsForSession(45, 75)).toBe(0);
    expect(extraCarbsForSession(120, 75)).toBe(80);
  });
});
