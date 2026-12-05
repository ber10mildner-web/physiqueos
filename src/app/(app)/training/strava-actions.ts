"use server";
import { requireUser } from "@/lib/auth";
import { getCardio } from "@/lib/data/training";
import { createAdminClient } from "@/lib/supabase/admin";
import { StravaError, accessToken, isStravaConfigured, listActivities } from "@/lib/strava/client";
import { ROUTE_ACTIVITIES, matchActivity, toOverview, type StravaOverview } from "@/lib/strava/activity";

export type StravaOverviewResult = { ok: true; overview: StravaOverview | null } | { ok: false; error: "not_connected" | "reconnect" | "rate_limit" | "failed" };

/**
 * Route and headline stats for one of the user's cardio sessions, fetched live from
 * Strava when the session is opened. Nothing from Strava is saved or passed on
 * (Strava API policy), so it also never reaches the Claude connector.
 */
export async function stravaOverviewAction(sessionId: string): Promise<StravaOverviewResult> {
  const { supabase, userId } = await requireUser();
  const session = await getCardio(sessionId);
  if (!session || !ROUTE_ACTIVITIES.includes(session.activity)) return { ok: true, overview: null };
  const admin = createAdminClient();
  if (!admin || !isStravaConfigured()) return { ok: false, error: "not_connected" };
  try {
    const token = await accessToken(admin, userId);
    if (!token) return { ok: false, error: "not_connected" };
    const { data: src } = await supabase.from("cardio_sessions").select("source_id").eq("id", sessionId).maybeSingle();
    // Strava filters by UTC start; a day either side covers every time zone, the match checks the local date.
    const day = Date.parse(`${session.session_date}T00:00:00Z`) / 1000;
    const activities = await listActivities(token, day - 86400, day + 2 * 86400);
    const match = matchActivity({ ...session, source_id: src?.source_id ?? null }, activities);
    return { ok: true, overview: match ? toOverview(match) : null };
  } catch (e) {
    if (e instanceof StravaError) return { ok: false, error: e.auth ? "reconnect" : e.message === "rate_limit" ? "rate_limit" : "failed" };
    return { ok: false, error: "failed" };
  }
}
