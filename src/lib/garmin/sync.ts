import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, todayIn } from "@/lib/dates";
import { addCardio } from "@/lib/data/training";
import { upsertHealth } from "@/lib/data/health";
import { decrypt, encrypt } from "./crypto";
import { GarminError, getActivities, getActivityDetails, getDay, getDisplayName, needsRefresh, refreshTokens } from "./client";
import { deviceSyncTime, mapActivity, mapActivityStats, mapHealth, mapRoute, parseTokens, type GarminTokens } from "./map";

export interface SyncResult {
  ok: boolean;
  days: number;
  activities: number;
  error?: string;
  /** Diagnostic hint when Garmin returned no health values at all. */
  note?: string;
}

/**
 * Syncs one user's Garmin data with the admin client (RLS bypassed, every
 * write scoped to `userId`). Rotated tokens are saved before anything else.
 */
export async function syncUser(admin: SupabaseClient, userId: string, days = 3): Promise<SyncResult> {
  const { data: row, error } = await admin.from("garmin_connections").select("enc_tokens, display_name, time_zone").eq("user_id", userId).maybeSingle();
  if (error || !row) return { ok: false, days: 0, activities: 0, error: "not_connected" };

  const fail = async (msg: string) => {
    await admin.from("garmin_connections").update({ status: "error", last_error: msg.slice(0, 300), updated_at: new Date().toISOString() }).eq("user_id", userId);
    return { ok: false, days: 0, activities: 0, error: msg };
  };

  let tokens: GarminTokens | null;
  try {
    tokens = parseTokens(decrypt(row.enc_tokens));
  } catch {
    tokens = null;
  }
  if (!tokens) return fail("Gespeicherter Schlüssel ist ungültig. Bitte neu verbinden.");

  try {
    if (needsRefresh(tokens)) {
      tokens = await refreshTokens(tokens);
      const { error: se } = await admin
        .from("garmin_connections")
        .update({ enc_tokens: encrypt(JSON.stringify(tokens)), updated_at: new Date().toISOString() })
        .eq("user_id", userId);
      if (se) return fail(`Neuer Schlüssel konnte nicht gespeichert werden: ${se.message}`);
    }

    let displayName = row.display_name as string | null;
    if (!displayName) {
      displayName = await getDisplayName(tokens);
      await admin.from("garmin_connections").update({ display_name: displayName }).eq("user_id", userId);
    }

    const ctx = { supabase: admin, userId };
    const today = todayIn(row.time_zone);
    let written = 0;
    let writeError: string | null = null;
    const diag = new Set<string>();
    for (let i = 0; i < days; i++) {
      const date = addDays(today, -i);
      const day = await getDay(tokens, displayName, date);
      const values = mapHealth(day.sleep, day.hrv, day.summary);
      day.errors.forEach((e) => diag.add(e));
      if (Object.keys(values).length === 0) {
        // Describe what Garmin actually sent, without any values (field names only).
        const shape = (v: unknown) => (v && typeof v === "object" ? Object.keys(v as object).slice(0, 8).join(",") || "leer" : String(v));
        diag.add(`${date}: sleep{${shape(day.sleep)}} hrv{${shape(day.hrv)}} summary{${shape(day.summary)}}`);
        continue;
      }
      const res = await upsertHealth({ date, ...values, source: "garmin", device_synced_at: deviceSyncTime(day.summary) ?? undefined }, ctx);
      if (res.ok) written++;
      else writeError ??= res.error;
    }

    let acts = 0;
    for (const a of await getActivities(tokens, addDays(today, -(days - 1)), today)) {
      const mapped = mapActivity(a);
      if (!mapped) continue;
      const res = await addCardio(mapped, ctx);
      if (res.ok) acts++;
      else writeError ??= res.error;
    }
    if (writeError) return fail(`Speichern fehlgeschlagen: ${writeError}`);

    // Routes are a nice extra: a failure here never fails the sync.
    await syncRoutes(admin, userId, tokens, today).catch(() => undefined);

    await admin
      .from("garmin_connections")
      .update({ status: "ok", last_error: null, last_sync_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    const note = written === 0 && diag.size ? [...diag].slice(0, 4).join(" | ").slice(0, 600) : undefined;
    return { ok: true, days: written, activities: acts, note };
  } catch (e) {
    const msg = e instanceof GarminError ? (e.auth ? `${e.message}. Bitte neu verbinden.` : e.message) : e instanceof Error ? e.message : "Unbekannter Fehler";
    return fail(msg);
  }
}

/** Outdoor activities where a GPS route can exist. */
const ROUTE_ACTIVITIES = ["run", "bike", "walk", "hike", "swim", "row", "other"];
const ROUTE_DAYS = 30;
const ROUTES_PER_SYNC = 10;

/**
 * Adds GPS route and headline values (elevation, max heart rate, moving time, start
 * time) to Garmin sessions of the last 30 days that don't have them yet. Updates
 * only existing rows, so sessions the user deleted never come back. At most 10
 * detail requests per sync; "" marks "checked, no route" so nothing is asked twice.
 */
export async function syncRoutes(admin: SupabaseClient, userId: string, tokens: GarminTokens, today: string) {
  const from = addDays(today, -(ROUTE_DAYS - 1));
  const { data: rows, error } = await admin
    .from("cardio_sessions")
    .select("id, source_id")
    .eq("user_id", userId)
    .eq("source", "garmin")
    .is("route_polyline", null)
    .in("activity", ROUTE_ACTIVITIES)
    .gte("session_date", from)
    .order("session_date", { ascending: false })
    .limit(ROUTES_PER_SYNC);
  if (error || !rows?.length) return 0;
  const stats = new Map<string, ReturnType<typeof mapActivityStats>>();
  for (const a of await getActivities(tokens, from, today)) {
    const id = (a as { activityId?: unknown })?.activityId;
    if (typeof id === "number") stats.set(String(id), mapActivityStats(a));
  }
  let done = 0;
  for (const r of rows) {
    if (!r.source_id) continue;
    let route = "";
    try {
      route = mapRoute(await getActivityDetails(tokens, r.source_id));
    } catch (e) {
      if (e instanceof GarminError && (e.auth || e.status === 429)) break;
      // Activity deleted at Garmin: mark as checked. Anything else (server hiccup): try again next sync.
      if (!(e instanceof GarminError && e.status === 404)) continue;
    }
    const { error: ue } = await admin
      .from("cardio_sessions")
      .update({ route_polyline: route, ...(stats.get(r.source_id) ?? {}) })
      .eq("id", r.id)
      .eq("user_id", userId);
    if (!ue) done++;
  }
  return done;
}
