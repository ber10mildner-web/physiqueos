import { createAdminClient } from "@/lib/supabase/admin";
import { isPushConfigured, pushToUser } from "@/lib/push";
import { loadWeeklyDigest } from "@/lib/weekly/load";
import { DEFAULT_TIME_ZONE, isValidTimeZone, todayIn } from "@/lib/dates";
import { isLocale } from "@/lib/i18n";

export const maxDuration = 60;

/**
 * Sunday evening Vercel cron (see vercel.json): computes the week for everyone who
 * switched the weekly summary on and sends it as a push notification. No AI involved.
 * Vercel sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const admin = createAdminClient();
  if (!admin || !isPushConfigured()) return new Response("Not configured", { status: 503 });
  const { data, error } = await admin.from("profiles").select("id, locale").eq("weekly_summary", true).limit(500);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  let users = 0;
  for (const p of data ?? []) {
    const { count } = await admin.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("user_id", p.id);
    if (!count) continue; // nobody to notify; the start page shows the summary anyway
    try {
      const { data: g } = await admin.from("garmin_connections").select("time_zone").eq("user_id", p.id).maybeSingle();
      const today = todayIn(isValidTimeZone(g?.time_zone) ? g.time_zone : DEFAULT_TIME_ZONE);
      const locale = isLocale(p.locale) ? p.locale : "de";
      const digest = await loadWeeklyDigest(today, locale, { supabase: admin, userId: p.id });
      const res = await pushToUser(admin, p.id, { title: digest.title, body: digest.body, url: `/week?start=${digest.monday}` });
      sent += res.sent;
      users++;
    } catch (e) {
      console.error("weekly summary failed", e);
    }
  }
  return Response.json({ users, sent });
}
