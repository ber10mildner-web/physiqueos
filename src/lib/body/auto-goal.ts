import "server-only";
import { getGoalOn, getLatestWeight, getProfile } from "@/lib/data";
import { getBodyGoal } from "@/lib/data/body-goal";
import { getSportProfile } from "@/lib/data/sport";
import type { Ctx } from "@/lib/data/core";
import { ageFromBirthDate } from "@/lib/nutrition/energy";
import { phaseForGoal, suggestTargetsForGoal } from "./goals";
import { sportMacros } from "@/lib/sport/nutrition";

/**
 * Saves calorie and macro targets from the body goal as soon as everything for the
 * calculation is there (sex, birth date, height, activity, a weight and a goal) and
 * the user has no targets yet. So a new user never has to press "use suggestion"
 * on a separate page. Existing targets are never touched.
 * Returns true when targets were created.
 */
export async function ensureGoalTargets(ctx: Ctx, today: string): Promise<boolean> {
  const [existing, profile, weight, body, sport] = await Promise.all([
    getGoalOn(today, ctx),
    getProfile(ctx),
    getLatestWeight(ctx),
    getBodyGoal(ctx),
    getSportProfile(ctx),
  ]);
  if (existing || !body.goal_type) return false;
  if (!profile?.sex || !profile.birth_date || !profile.height_cm || !profile.activity_level || !weight) return false;
  const p = {
    sex: profile.sex,
    ageYears: ageFromBirthDate(profile.birth_date),
    heightCm: profile.height_cm,
    weightKg: weight.weight_kg,
    activity: profile.activity_level,
  };
  const s = suggestTargetsForGoal(p, { goal: body.goal_type, level: body.training_level, goalWeightKg: body.goal_weight_kg, paceKgWeek: body.goal_pace_kg_week });
  const targets = sportMacros(s.targets, p.weightKg, sport.sport_type, body.goal_type);
  const { error } = await ctx.supabase.from("nutrition_goals").insert({
    user_id: ctx.userId,
    valid_from: today,
    phase: phaseForGoal(body.goal_type),
    energy_kcal: targets.energy_kcal,
    protein_g: targets.protein_g,
    carbs_g: targets.carbs_g,
    fat_g: targets.fat_g,
    fiber_g: targets.fiber_g,
  });
  return !error;
}
