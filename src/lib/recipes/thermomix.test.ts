import { describe, expect, it } from "vitest";
import { getRecipeIdea, ideaIngredients, ideaStepTemplates, listRecipeIdeas } from "./catalog";
import { recipeNutrition } from "@/lib/nutrition/recipe";
import { hasRequiredNutrients } from "@/lib/nutrition/nutrients";
import { formatTm, renderStep, scaledGrams } from "./thermomix-format";
import { fitsGoal, goalLimits } from "./goal-fit";

describe("Thermomix family ideas", () => {
  const tm = listRecipeIdeas("de").filter((i) => i.thermomix);

  it("has at least ten family recipes with complete macros", () => {
    expect(tm.length).toBeGreaterThanOrEqual(10);
    for (const idea of tm) {
      expect(idea.family).toBe(true);
      const n = recipeNutrition(ideaIngredients(idea), idea.cookedWeightG);
      expect(hasRequiredNutrients(n.per100g), idea.slug).toBe(true);
      expect(idea.stepSettings.some(Boolean), idea.slug).toBe(true);
      expect(idea.steps.join(" ")).not.toMatch(/\{\{/);
    }
  });

  it("keeps the mixing bowl under its maximum (Varoma/side dishes excluded roughly)", () => {
    for (const idea of tm) {
      const raw = idea.ingredients.reduce((s, i) => s + i.amount_g, 0);
      // Varoma meals hold most of their weight in the Varoma, so the limit is the total dish.
      expect(raw, idea.slug).toBeLessThan(2400);
    }
  });

  it("scales amounts, cooked weight and step amounts with the servings", () => {
    const base = getRecipeIdea("tm-haehnchen-reis-varoma", "de")!;
    const half = getRecipeIdea("tm-haehnchen-reis-varoma", "de", 2)!;
    expect(half.servings).toBe(2);
    expect(half.baseServings).toBe(4);
    expect(half.ingredients[0].amount_g).toBe(base.ingredients[0].amount_g / 2);
    expect(half.cookedWeightG).toBe(Math.round(base.cookedWeightG! / 2));
    expect(half.steps.join(" ")).toContain("140 g Reis");
    expect(base.steps.join(" ")).toContain("280 g Reis");
    // Per 100 g nothing changes when scaling.
    const a = recipeNutrition(ideaIngredients(base), base.cookedWeightG).per100g.energy_kcal!;
    const b = recipeNutrition(ideaIngredients(half), half.cookedWeightG).per100g.energy_kcal!;
    expect(Math.abs(a - b)).toBeLessThan(1);
    expect(ideaStepTemplates("tm-haehnchen-reis-varoma", "de").join(" ")).toContain("{{280}}");
  });

  it("estimates water that boils off while simmering", () => {
    const idea = getRecipeIdea("tm-rote-linsen-dal", "de")!;
    const raw = idea.ingredients.reduce((s, i) => s + i.amount_g, 0);
    expect(idea.cookedWeightG).toBe(raw - 100);
  });

  it("old ideas stay single-serving and not Thermomix", () => {
    const oats = getRecipeIdea("overnight-oats-beeren", "de")!;
    expect(oats.thermomix).toBe(false);
    expect(oats.family).toBe(false);
    expect(oats.stepSettings.every((s) => s === null)).toBe(true);
  });
});

describe("thermomix format", () => {
  it("formats settings in German and English", () => {
    expect(formatTm({ sec: 5, speed: 5 }, "de")).toBe("5 Sek. / Stufe 5");
    expect(formatTm({ min: 20, temp: 100, reverse: true, speed: "spoon" }, "de")).toBe("20 Min. / 100 °C / Linkslauf / Sanftrührstufe");
    expect(formatTm({ min: 25, temp: "varoma", speed: 1 }, "en")).toBe("25 min / Varoma / speed 1");
  });

  it("renders scaled amounts in steps", () => {
    expect(renderStep("{{280}} Reis", 1.5)).toBe("420 g Reis");
    expect(scaledGrams(4, 0.5)).toBe(2);
    expect(scaledGrams(283, 1)).toBe(285);
  });
});

describe("goal fit", () => {
  const goal = { energy_kcal: 2000, protein_g: 160 };
  it("needs at most 40 % of calories and at least 25 % of protein", () => {
    expect(fitsGoal({ energy_kcal: 520, protein_g: 46 }, goal)).toBe(true);
    expect(fitsGoal({ energy_kcal: 900, protein_g: 60 }, goal)).toBe(false);
    expect(fitsGoal({ energy_kcal: 400, protein_g: 19 }, goal)).toBe(false);
    expect(fitsGoal({ energy_kcal: 400, protein_g: 40 }, null)).toBe(false);
    expect(goalLimits(goal)).toEqual({ kcal: 800, protein: 40 });
  });
});
