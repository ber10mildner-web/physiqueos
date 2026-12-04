import "server-only";
import { z } from "zod";
import { ctxOr, type Ctx } from "./core";
import { dateSchema, type Result } from "./mutations";
import { getProfile, getLatestWeight } from "./index";
import { getBodyGoal, saveBodyGoal, type BodyGoal } from "./body-goal";
import { getSportProfile } from "./sport";
import { phaseForGoal, suggestTargetsForGoal } from "@/lib/body/goals";
import { ageFromBirthDate, suggestTargets, type ActivityLevel, type Sex, type Targets } from "@/lib/nutrition/energy";
import { sportMacros } from "@/lib/sport/nutrition";

/**
 * Setting up profile, body goal and nutrition targets from outside the settings
 * forms (Claude via MCP, e.g. after a voice message). Fields left out stay as they are.
 */

export interface ProfilePatch {
  display_name?: string | null;
  sex?: Sex | null;
  birth_date?: string | null;
  height_cm?: number | null;
  activity_level?: ActivityLevel | null;
}

const patchSchema = z.object({
  display_name: z.string().trim().max(80).nullable().optional(),
  sex: z.enum(["male", "female"]).nullable().optional(),
  birth_date: dateSchema.nullable().optional(),
  height_cm: z.number().min(100).max(250).nullable().optional(),
  activity_level: z.enum(["sedentary", "light", "moderate", "active", "very_active"]).nullable().optional(),
});

export async function saveProfilePatch(patch: ProfilePatch, ctx?: Ctx): Promise<Result> {
  const parsed = patchSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, error: "invalid profile values" };
  const update = Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined));
  if (!Object.keys(update).length) return { ok: true };
  if (update.display_name === "") update.display_name = null;
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase.from("profiles").update(update).eq("id", userId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Merges given body-goal fields into the stored ones. */
export async function patchBodyGoal(patch: Partial<BodyGoal>, ctx?: Ctx): Promise<Result> {
  if (!Object.values(patch).some((v) => v !== undefined)) return { ok: true };
  const cur = await getBodyGoal(ctx);
  const pick = <K extends keyof BodyGoal>(k: K): BodyGoal[K] => (patch[k] === undefined ? cur[k] : (patch[k] as BodyGoal[K]));
  return saveBodyGoal(
    { goal_weight_kg: pick("goal_weight_kg"), goal_pace_kg_week: pick("goal_pace_kg_week"), goal_type: pick("goal_type"), training_level: pick("training_level"), goal_note: pick("goal_note") },
    ctx,
  );
}

/**
 * Visely's start targets from profile, latest weight, body goal and sport (the
 * same calculation as the goal form). Lists what is missing when it can't calculate.
 */
export async function suggestedTargets(today: string, ctx?: Ctx): Promise<{ ok: true; targets: Targets; phase: "cut" | "maintenance" | "lean_bulk"; tdee: number; aim_kg_per_week: number | null } | { ok: false; missing: string[] }> {
  const [profile, weight, goal, sport] = await Promise.all([getProfile(ctx), getLatestWeight(ctx), getBodyGoal(ctx), getSportProfile(ctx)]);
  const missing = [
    !profile?.sex && "sex",
    !profile?.birth_date && "birth_date",
    !profile?.height_cm && "height_cm",
    !profile?.activity_level && "activity_level",
    !weight && "weight (log_weight)",
  ].filter((x): x is string => Boolean(x));
  if (missing.length || !profile || !weight) return { ok: false, missing };
  const p = {
    sex: profile.sex as Sex,
    ageYears: ageFromBirthDate(profile.birth_date!, new Date(`${today}T12:00:00`)),
    heightCm: profile.height_cm!,
    weightKg: weight.weight_kg,
    activity: profile.activity_level as ActivityLevel,
  };
  const s = goal.goal_type
    ? suggestTargetsForGoal(p, { goal: goal.goal_type, level: goal.training_level, goalWeightKg: goal.goal_weight_kg, paceKgWeek: goal.goal_pace_kg_week })
    : { ...suggestTargets(p, "maintenance"), aimKgPerWeek: null };
  return {
    ok: true,
    targets: sportMacros(s.targets, p.weightKg, sport.sport_type, goal.goal_type),
    phase: goal.goal_type ? phaseForGoal(goal.goal_type) : "maintenance",
    tdee: s.tdee,
    aim_kg_per_week: s.aimKgPerWeek,
  };
}

const targetsSchema = z.object({
  phase: z.enum(["cut", "maintenance", "lean_bulk", "custom"]),
  energy_kcal: z.number().int().min(800).max(8000),
  protein_g: z.number().int().min(0).max(600),
  carbs_g: z.number().int().min(0).max(1200),
  fat_g: z.number().int().min(0).max(400),
  fiber_g: z.number().int().min(0).max(150),
  valid_from: dateSchema,
});

/**
 * Saves nutrition targets from `valid_from` on (goal history stays). Special
 * weekdays of the goal in effect are kept as they are.
 */
export async function saveNutritionTargets(input: z.infer<typeof targetsSchema>, ctx?: Ctx): Promise<Result> {
  const parsed = targetsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid targets" };
  const { supabase, userId } = await ctxOr(ctx);
  const { data: cur } = await supabase
    .from("nutrition_goals")
    .select("alt_days, alt_energy_kcal, alt_protein_g, alt_carbs_g, alt_fat_g, alt_fiber_g")
    .eq("user_id", userId)
    .lte("valid_from", parsed.data.valid_from)
    .order("valid_from", { ascending: false })
    .limit(1)
    .maybeSingle();
  const alt = cur?.alt_days?.length
    ? cur
    : { alt_days: [], alt_energy_kcal: null, alt_protein_g: null, alt_carbs_g: null, alt_fat_g: null, alt_fiber_g: null };
  const { error } = await supabase.from("nutrition_goals").upsert({ ...parsed.data, ...alt, user_id: userId }, { onConflict: "user_id,valid_from" });
  return error ? { ok: false, error: error.message } : { ok: true };
}
