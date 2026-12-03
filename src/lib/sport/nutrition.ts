/**
 * Macro split by kind of sport. Pure (tested). Calories stay as they are; only
 * the split between protein, carbs and fat changes.
 *
 * - Gym and general fitness: Visely's default (protein 1.8–2.2 g/kg by goal,
 *   25 % fat, rest carbs).
 * - Endurance: protein 1.6 g/kg (1.8 in a deficit), fat 25 %, the rest carbs,
 *   which usually lands at 4–7 g/kg. Sources: ACSM/AND/DC joint position on
 *   nutrition and athletic performance (Thomas et al. 2016: 1.2–2.0 g/kg protein,
 *   carbs 5–7 g/kg for moderate and 6–10 g/kg for high training volume),
 *   ISSN position stand protein 2017.
 * - Hybrid and team sports: in between (protein 1.8 g/kg, 2.0 in a deficit).
 */
import type { Targets } from "@/lib/nutrition/energy";
import type { GoalType } from "@/lib/body/goals";
import type { SportType } from "./index";

const roundTo = (v: number, step: number) => Math.round(v / step) * step;

export function sportProteinPerKg(sport: SportType, goal: GoalType | null): number | null {
  const deficit = goal === "fat_loss" || goal === "recomp";
  if (sport === "endurance") return deficit ? 1.8 : 1.6;
  if (sport === "hybrid" || sport === "team") return deficit ? 2.0 : 1.8;
  return null; // gym / general: keep Visely's default
}

/** Re-splits targets for the sport; returns them unchanged for gym, general fitness or no sport. */
export function sportMacros(t: Targets, weightKg: number, sport: SportType | null, goal: GoalType | null): Targets {
  if (!sport || weightKg <= 0) return t;
  const perKg = sportProteinPerKg(sport, goal);
  if (perKg === null) return t;
  const protein = roundTo(weightKg * perKg, 5);
  const fat = roundTo((t.energy_kcal * 0.25) / 9, 5);
  const carbs = Math.max(0, roundTo((t.energy_kcal - protein * 4 - fat * 9) / 4, 5));
  return { ...t, protein_g: protein, fat_g: fat, carbs_g: carbs };
}

/** Extra carbs for a long endurance session: about 1 g per kg body weight per hour beyond the first hour. */
export function extraCarbsForSession(minutes: number, weightKg: number): number {
  if (minutes < 75 || weightKg <= 0) return 0;
  return roundTo(((minutes - 60) / 60) * weightKg, 10);
}
