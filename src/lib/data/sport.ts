import "server-only";
import { z } from "zod";
import { ctxOr, missingColumn, type Ctx } from "./core";
import type { Result } from "./mutations";
import { dateSchema } from "./mutations";
import {
  INTENSITIES,
  MAX_CUSTOM_SPORTS,
  PLANNED_ACTIVITIES,
  SPORT_TYPES,
  combinedSport,
  isSportType,
  normalizeCustomSports,
  normalizeSportTypes,
  type PlannedSession,
  type SportType,
} from "@/lib/sport";

export interface SportProfile {
  /** Everything the user picked under "Was machst du?" (several allowed). */
  sport_types: SportType[];
  /** The picks combined into one type, which the rest of Visely works with (see combinedSport). */
  sport_type: SportType | null;
  /** Own sports the user added, e.g. "Volleyball"; they can log sessions of them. */
  custom_sports: string[];
  /** The exact goal in the user's words, e.g. "In 3 Monaten 50 km laufen". */
  sport_goal: string | null;
  sport_goal_date: string | null;
  /** Extra details for Claude (training days, current level, injuries, equipment …). */
  sport_note: string | null;
}

export const EMPTY_SPORT: SportProfile = { sport_types: [], sport_type: null, custom_sports: [], sport_goal: null, sport_goal_date: null, sport_note: null };

/** Sport types and goal. Empty (not an error) before the migrations have run. */
export async function getSportProfile(ctx?: Ctx): Promise<SportProfile> {
  const { supabase, userId } = await ctxOr(ctx);
  let { data, error } = await supabase.from("profiles").select("sport_type, sport_types, custom_sports, sport_goal, sport_goal_date, sport_note").eq("id", userId).maybeSingle();
  if (missingColumn(error)) ({ data, error } = await supabase.from("profiles").select("sport_type, sport_goal, sport_goal_date, sport_note").eq("id", userId).maybeSingle());
  if (error || !data) return EMPTY_SPORT;
  const row = data as Record<string, unknown>;
  // Older rows only have the single sport_type.
  const types = normalizeSportTypes(Array.isArray(row.sport_types) && row.sport_types.length ? row.sport_types : isSportType(row.sport_type) ? [row.sport_type] : []);
  return {
    sport_types: types,
    sport_type: combinedSport(types),
    custom_sports: normalizeCustomSports(row.custom_sports),
    sport_goal: (row.sport_goal as string | null) ?? null,
    sport_goal_date: (row.sport_goal_date as string | null) ?? null,
    sport_note: (row.sport_note as string | null) ?? null,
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
  sport_types: z.array(z.enum(SPORT_TYPES)).max(SPORT_TYPES.length),
  custom_sports: z.array(z.string().trim().min(1).max(40)).max(MAX_CUSTOM_SPORTS).optional(),
  sport_goal: text(300),
  sport_goal_date: dateSchema.nullable(),
  sport_note: text(2000),
});

export type SportInput = z.input<typeof sportSchema>;

export async function saveSportProfile(input: SportInput, ctx?: Ctx): Promise<Result> {
  const parsed = sportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  const types = normalizeSportTypes(parsed.data.sport_types);
  const base = { sport_type: combinedSport(types), sport_goal: parsed.data.sport_goal, sport_goal_date: parsed.data.sport_goal_date, sport_note: parsed.data.sport_note };
  const row = { ...base, sport_types: types, ...(parsed.data.custom_sports ? { custom_sports: normalizeCustomSports(parsed.data.custom_sports) } : {}) };
  let { error } = await supabase.from("profiles").update(row).eq("id", userId);
  // Before the multi-sport migration: keep the combined type at least.
  if (missingColumn(error)) ({ error } = await supabase.from("profiles").update(base).eq("id", userId));
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Adds an own sport to the user's list (when they log a session of a new one). */
export async function addCustomSport(name: string, ctx?: Ctx): Promise<Result> {
  const clean = normalizeCustomSports([name])[0];
  if (!clean) return { ok: false, error: "invalid" };
  const cur = await getSportProfile(ctx);
  if (cur.custom_sports.some((s) => s.toLowerCase() === clean.toLowerCase())) return { ok: true };
  if (cur.custom_sports.length >= MAX_CUSTOM_SPORTS) return { ok: false, error: "too_many" };
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase
    .from("profiles")
    .update({ custom_sports: [...cur.custom_sports, clean] })
    .eq("id", userId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------- planned sessions (training plan, usually written by Claude) ----------

const SESSION_COLUMNS = "id, session_date, activity, title, details, duration_min, distance_km, intensity, source";

/** Planned sessions in a date range (oldest first). Empty before the migration has run. */
export async function listPlannedSessions(from: string, to: string, ctx?: Ctx): Promise<PlannedSession[]> {
  const { supabase, userId } = await ctxOr(ctx);
  const { data, error } = await supabase.from("planned_sessions").select(SESSION_COLUMNS).eq("user_id", userId).gte("session_date", from).lte("session_date", to).order("session_date").order("created_at").limit(500);
  if (error) return [];
  return (data ?? []).map((r) => ({ ...r, distance_km: r.distance_km === null ? null : Number(r.distance_km) })) as PlannedSession[];
}

export const plannedSessionSchema = z.object({
  date: dateSchema,
  activity: z.enum(PLANNED_ACTIVITIES),
  title: z.string().trim().min(1).max(120),
  details: z.string().trim().max(1000).nullish(),
  duration_min: z.number().int().min(0).max(1440).nullish(),
  distance_km: z.number().min(0).max(1000).nullish(),
  intensity: z.enum(INTENSITIES).nullish(),
});

/**
 * Saves planned sessions. With `replace`, sessions from the same source in the
 * covered date range are removed first, so a re-plan never leaves duplicates.
 */
export async function savePlannedSessions(
  sessions: z.input<typeof plannedSessionSchema>[],
  opts: { replace: boolean; source: "manual" | "claude" },
  ctx?: Ctx,
): Promise<Result & { saved?: number; removed?: number }> {
  const parsed = z.array(plannedSessionSchema).min(1).max(400).safeParse(sessions);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  let removed = 0;
  if (opts.replace) {
    const dates = parsed.data.map((s) => s.date).sort();
    const { data, error } = await supabase.from("planned_sessions").delete().eq("user_id", userId).eq("source", opts.source).gte("session_date", dates[0]).lte("session_date", dates.at(-1)!).select("id");
    if (error) return { ok: false, error: error.message };
    removed = data?.length ?? 0;
  }
  const rows = parsed.data.map((s) => ({
    user_id: userId,
    session_date: s.date,
    activity: s.activity,
    title: s.title,
    details: s.details || null,
    duration_min: s.duration_min ?? null,
    distance_km: s.distance_km === null || s.distance_km === undefined ? null : Math.round(s.distance_km * 100) / 100,
    intensity: s.intensity ?? null,
    source: opts.source,
  }));
  const { error } = await supabase.from("planned_sessions").insert(rows);
  return error ? { ok: false, error: error.message } : { ok: true, saved: rows.length, removed };
}

/** Deletes planned sessions by id, or all of them in a date range. */
export async function deletePlannedSessions(target: { ids: string[] } | { from: string; to: string }, ctx?: Ctx): Promise<Result & { removed?: number }> {
  const { supabase, userId } = await ctxOr(ctx);
  let q = supabase.from("planned_sessions").delete().eq("user_id", userId);
  if ("ids" in target) {
    if (!target.ids.length || target.ids.some((id) => !z.string().uuid().safeParse(id).success)) return { ok: false, error: "invalid" };
    q = q.in("id", target.ids);
  } else {
    if (!dateSchema.safeParse(target.from).success || !dateSchema.safeParse(target.to).success) return { ok: false, error: "invalid" };
    q = q.gte("session_date", target.from).lte("session_date", target.to);
  }
  const { data, error } = await q.select("id");
  return error ? { ok: false, error: error.message } : { ok: true, removed: data?.length ?? 0 };
}

/** Moves a planned session to another day (e.g. a missed run to today). */
export async function movePlannedSession(id: string, date: string, ctx?: Ctx): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success || !dateSchema.safeParse(date).success) return { ok: false, error: "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase.from("planned_sessions").update({ session_date: date }).eq("user_id", userId).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Edits a planned session (date, activity, title, details, duration, distance, intensity) from the app. */
export async function updatePlannedSession(id: string, patch: z.input<typeof plannedSessionSchema>, ctx?: Ctx): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "invalid" };
  const parsed = plannedSessionSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid" };
  const s = parsed.data;
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase
    .from("planned_sessions")
    .update({
      session_date: s.date,
      activity: s.activity,
      title: s.title,
      details: s.details || null,
      duration_min: s.duration_min ?? null,
      distance_km: s.distance_km === null || s.distance_km === undefined ? null : Math.round(s.distance_km * 100) / 100,
      intensity: s.intensity ?? null,
    })
    .eq("user_id", userId)
    .eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function getPlannedSession(id: string, ctx?: Ctx): Promise<PlannedSession | null> {
  if (!z.string().uuid().safeParse(id).success) return null;
  const { supabase, userId } = await ctxOr(ctx);
  const { data } = await supabase.from("planned_sessions").select(SESSION_COLUMNS).eq("user_id", userId).eq("id", id).maybeSingle();
  return data ? ({ ...data, distance_km: data.distance_km === null ? null : Number(data.distance_km) } as PlannedSession) : null;
}
