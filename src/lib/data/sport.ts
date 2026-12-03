import "server-only";
import { z } from "zod";
import { ctxOr, type Ctx } from "./core";
import type { Result } from "./mutations";
import { dateSchema } from "./mutations";
import { SPORT_TYPES, isSportType, type SportType } from "@/lib/sport";

export interface SportProfile {
  sport_type: SportType | null;
  /** The exact goal in the user's words, e.g. "In 3 Monaten 50 km laufen". */
  sport_goal: string | null;
  sport_goal_date: string | null;
  /** Extra details for Claude (training days, current level, injuries, equipment …). */
  sport_note: string | null;
}

export const EMPTY_SPORT: SportProfile = { sport_type: null, sport_goal: null, sport_goal_date: null, sport_note: null };

/** Sport type and goal. Empty (not an error) before the migration has run. */
export async function getSportProfile(ctx?: Ctx): Promise<SportProfile> {
  const { supabase, userId } = await ctxOr(ctx);
  const { data, error } = await supabase.from("profiles").select("sport_type, sport_goal, sport_goal_date, sport_note").eq("id", userId).maybeSingle();
  if (error || !data) return EMPTY_SPORT;
  return {
    sport_type: isSportType(data.sport_type) ? data.sport_type : null,
    sport_goal: data.sport_goal ?? null,
    sport_goal_date: data.sport_goal_date ?? null,
    sport_note: data.sport_note ?? null,
  };
}

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => v || null);

export const sportSchema = z.object({
  sport_type: z.enum(SPORT_TYPES).nullable(),
  sport_goal: text(300),
  sport_goal_date: dateSchema.nullable(),
  sport_note: text(2000),
});

export async function saveSportProfile(input: z.input<typeof sportSchema>, ctx?: Ctx): Promise<Result> {
  const parsed = sportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", userId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
