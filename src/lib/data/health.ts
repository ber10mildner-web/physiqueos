import "server-only";
import { z } from "zod";
import { check, ctxOr, type Ctx } from "./core";
import { dateSchema, type Result } from "./mutations";
import type { DailyHealth } from "./types";

export async function getHealthRange(from: string, to: string, ctx?: Ctx): Promise<DailyHealth[]> {
  const { supabase, userId } = await ctxOr(ctx);
  const { data, error } = await supabase
    .from("daily_health")
    .select("entry_date, sleep_score, sleep_minutes, resting_hr, hrv_ms, body_battery, steps, stress, active_kcal, bmr_kcal, source")
    .eq("user_id", userId)
    .gte("entry_date", from)
    .lte("entry_date", to)
    .order("entry_date", { ascending: false });
  check(error, !ctx);
  return (data ?? []) as DailyHealth[];
}

const int = (min: number, max: number) => z.number().int().min(min).max(max).nullish();
export const healthSchema = z.object({
  date: dateSchema,
  sleep_score: int(0, 100),
  sleep_minutes: int(0, 1440),
  resting_hr: int(20, 200),
  hrv_ms: int(0, 300),
  body_battery: int(0, 100),
  steps: int(0, 200000),
  stress: int(0, 100),
  active_kcal: int(0, 20000),
  bmr_kcal: int(500, 6000),
  source: z.enum(["manual", "garmin", "claude", "apple_health", "health_connect"]).default("manual"),
  /** Garmin only: when the watch last synced with Garmin Connect. */
  device_synced_at: z.string().datetime().nullish(),
});

/** Upserts one day. Fields that are not given are left unchanged. */
export async function upsertHealth(input: z.input<typeof healthSchema>, ctx?: Ctx): Promise<Result> {
  const parsed = healthSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  const { date, ...values } = parsed.data;
  const row: Record<string, unknown> = { user_id: userId, entry_date: date, updated_at: new Date().toISOString(), source: values.source };
  for (const [k, v] of Object.entries(values)) if (v !== undefined && k !== "source") row[k] = v;
  let { error } = await supabase.from("daily_health").upsert(row, { onConflict: "user_id,entry_date" });
  // Database without the device_synced_at column yet: save the rest.
  if (error && "device_synced_at" in row && /device_synced_at/.test(error.message)) {
    delete row.device_synced_at;
    ({ error } = await supabase.from("daily_health").upsert(row, { onConflict: "user_id,entry_date" }));
  }
  return error ? { ok: false, error: error.message } : { ok: true };
}

export interface HealthFreshness {
  entry_date: string;
  source: DailyHealth["source"];
  /** When Visely last saved the row. */
  updated_at: string;
  /** When the watch last synced with Garmin Connect (null if unknown). */
  device_synced_at: string | null;
}

/** How fresh the health rows of these days are. Works before the device_synced_at migration too. */
export async function getHealthFreshness(from: string, to: string, ctx?: Ctx): Promise<HealthFreshness[]> {
  const { supabase, userId } = await ctxOr(ctx);
  const query = (cols: string) => supabase.from("daily_health").select(cols).eq("user_id", userId).gte("entry_date", from).lte("entry_date", to);
  const res = await query("entry_date, source, updated_at, device_synced_at");
  if (!res.error) return (res.data ?? []) as unknown as HealthFreshness[];
  const old = await query("entry_date, source, updated_at");
  return ((old.data ?? []) as unknown as Omit<HealthFreshness, "device_synced_at">[]).map((r) => ({ ...r, device_synced_at: null }));
}
