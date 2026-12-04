import "server-only";
import { z } from "zod";
import { CARDIO_ACTIVITIES } from "@/lib/data/types";
import { ctxOr, type Ctx } from "@/lib/data/core";
import { dateSchema } from "@/lib/data/mutations";
import { HEALTH_FIELDS, isDuplicateWorkout, mergeDay, sourceFor, type DevicePayload, type ExistingCardio, type ExistingDay } from "./map";

/** At most this many days back per upload (the phone sends the last week). */
export const MAX_DAYS = 31;

const int = (min: number, max: number) => z.number().int().min(min).max(max).optional();
export const payloadSchema = z.object({
  platform: z.enum(["ios", "android"]),
  days: z
    .array(
      z.object({
        date: dateSchema,
        steps: int(0, 200000),
        sleep_minutes: int(1, 1440),
        resting_hr: int(20, 200),
        hrv_ms: int(1, 300),
        active_kcal: int(0, 20000),
        bmr_kcal: int(500, 6000),
      }),
    )
    .max(MAX_DAYS),
  workouts: z
    .array(
      z.object({
        date: dateSchema,
        activity: z.enum(CARDIO_ACTIVITIES),
        duration_min: z.number().positive().max(1440),
        distance_km: z.number().min(0).max(1000).nullable(),
        kcal: z.number().int().min(0).max(10000).nullable(),
        notes: z.string().max(200).nullable(),
        source_id: z.string().min(1).max(100),
      }),
    )
    .max(300),
  weights: z.array(z.object({ date: dateSchema, weight_kg: z.number().min(20).max(400) })).max(MAX_DAYS),
});

export interface DeviceSyncResult {
  ok: boolean;
  days: number;
  workouts: number;
  weights: number;
  error?: string;
}

/**
 * Saves what the phone read from Apple Health / Health Connect for the signed-in
 * user (RLS applies). Never overwrites values from another source: typed-in
 * values, Claude and the Garmin sync win, the phone fills gaps. Weights are only
 * added on days without a weigh-in.
 */
export async function saveDevicePayload(input: unknown, ctx?: Ctx): Promise<DeviceSyncResult> {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, days: 0, workouts: 0, weights: 0, error: "invalid" };
  const payload: DevicePayload = parsed.data;
  const { supabase, userId } = await ctxOr(ctx);
  const source = sourceFor(payload.platform);
  const dates = [...payload.days.map((d) => d.date), ...payload.workouts.map((w) => w.date), ...payload.weights.map((w) => w.date)].sort();
  if (dates.length === 0) return { ok: true, days: 0, workouts: 0, weights: 0 };
  const from = dates[0];
  const to = dates[dates.length - 1];
  let error: string | undefined;

  // Daily values
  let days = 0;
  if (payload.days.length) {
    const { data: rows, error: e } = await supabase
      .from("daily_health")
      .select(`entry_date, source, ${HEALTH_FIELDS.join(", ")}`)
      .eq("user_id", userId)
      .gte("entry_date", from)
      .lte("entry_date", to);
    if (e) return { ok: false, days: 0, workouts: 0, weights: 0, error: e.message };
    const existing = new Map(((rows ?? []) as unknown as (ExistingDay & { entry_date: string })[]).map((r) => [r.entry_date, r]));
    for (const day of payload.days) {
      const merged = mergeDay(existing.get(day.date) ?? null, day, source);
      if (!merged) continue;
      const { error: ue } = await supabase
        .from("daily_health")
        .upsert({ user_id: userId, entry_date: day.date, ...merged.values, source: merged.source, updated_at: new Date().toISOString() }, { onConflict: "user_id,entry_date" });
      if (ue) error ??= ue.message;
      else days++;
    }
  }

  // Workouts (cardio). Strength sessions are skipped on the phone already.
  let workouts = 0;
  if (payload.workouts.length) {
    const { data: rows, error: e } = await supabase
      .from("cardio_sessions")
      .select("session_date, activity, duration_min, source, source_id")
      .eq("user_id", userId)
      .gte("session_date", from)
      .lte("session_date", to);
    if (e) return { ok: false, days, workouts: 0, weights: 0, error: e.message };
    const existing = (rows ?? []) as ExistingCardio[];
    const known = new Set(existing.filter((r) => r.source === source).map((r) => r.source_id));
    for (const w of payload.workouts) {
      if (known.has(w.source_id) || isDuplicateWorkout(w, existing, source)) continue;
      const { error: ie } = await supabase
        .from("cardio_sessions")
        .upsert({ user_id: userId, session_date: w.date, activity: w.activity, duration_min: w.duration_min, distance_km: w.distance_km, kcal: w.kcal, notes: w.notes, source, source_id: w.source_id }, { onConflict: "user_id,source,source_id", ignoreDuplicates: true });
      if (ie) error ??= ie.message;
      else {
        workouts++;
        existing.push({ session_date: w.date, activity: w.activity, duration_min: w.duration_min, source, source_id: w.source_id });
      }
    }
  }

  // Weight: only on days without a weigh-in, never replacing one.
  let weights = 0;
  if (payload.weights.length) {
    const { data: rows, error: e } = await supabase.from("weight_entries").select("entry_date").eq("user_id", userId).gte("entry_date", from).lte("entry_date", to);
    if (e) return { ok: false, days, workouts, weights: 0, error: e.message };
    const have = new Set((rows ?? []).map((r) => r.entry_date as string));
    const fresh = payload.weights.filter((w) => !have.has(w.date));
    if (fresh.length) {
      const { error: we } = await supabase
        .from("weight_entries")
        .upsert(
          fresh.map((w) => ({ user_id: userId, entry_date: w.date, weight_kg: w.weight_kg, note: source === "apple_health" ? "Apple Health" : "Health Connect" })),
          { onConflict: "user_id,entry_date", ignoreDuplicates: true },
        );
      if (we) error ??= we.message;
      else weights = fresh.length;
    }
  }

  return error ? { ok: false, days, workouts, weights, error } : { ok: true, days, workouts, weights };
}
