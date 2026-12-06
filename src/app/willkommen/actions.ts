"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getToday, requireUser } from "@/lib/auth";
import { upsertWeight } from "@/lib/data/mutations";
import { ensureGoalTargets } from "@/lib/body/auto-goal";
import { GOAL_TYPES, TRAINING_LEVELS } from "@/lib/body/goals";
import { isIsoDate } from "@/lib/dates";

/** Marks the first-start guide as done (finished or skipped) and opens the app. */
export async function finishOnboarding(next: "/" = "/") {
  const { supabase, userId } = await requireUser();
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", userId);
  revalidatePath("/", "layout");
  redirect(next);
}

const aboutSchema = z.object({
  sex: z.enum(["male", "female"]),
  birth_date: z.string().refine(isIsoDate),
  height_cm: z.number().min(100).max(250),
  weight_kg: z.number().min(30).max(300),
  activity_level: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal_type: z.enum(GOAL_TYPES),
  training_level: z.enum(TRAINING_LEVELS),
});

/**
 * "About you" step of the first-start guide: body data, today's weight and the goal in one go.
 * Calories and macros are then saved right away from the goal, so the start page works at once.
 */
export async function saveAboutYou(input: z.input<typeof aboutSchema>): Promise<{ ok: boolean }> {
  const parsed = aboutSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const v = parsed.data;
  const ctx = await requireUser();
  const today = await getToday();
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ sex: v.sex, birth_date: v.birth_date, height_cm: v.height_cm, activity_level: v.activity_level, goal_type: v.goal_type, training_level: v.training_level })
    .eq("id", ctx.userId);
  if (error) return { ok: false };
  const w = await upsertWeight({ date: today, weight_kg: v.weight_kg, note: null }, ctx);
  if (!w.ok) return { ok: false };
  await ensureGoalTargets(ctx, today).catch(() => false);
  revalidatePath("/", "layout");
  return { ok: true };
}
