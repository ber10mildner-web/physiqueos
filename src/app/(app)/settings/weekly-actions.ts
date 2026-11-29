"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getToday, requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { isPushConfigured, pushToUser } from "@/lib/push";
import { loadWeeklyDigest } from "@/lib/weekly/load";

type R = { ok: true } | { ok: false; error: string };

export async function setWeeklySummary(on: boolean): Promise<R> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ weekly_summary: on }).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  if (!on) await supabase.from("push_subscriptions").delete().eq("user_id", userId);
  revalidatePath("/", "layout");
  return { ok: true };
}

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

/** Saves this phone's push address (from PushManager.subscribe). */
export async function savePushSubscription(raw: unknown): Promise<R> {
  const parsed = subscriptionSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { supabase, userId } = await requireUser();
  const { endpoint, keys } = parsed.data;
  const { error } = await supabase.from("push_subscriptions").upsert({ user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "user_id,endpoint" });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Sends this week's summary right now to the user's own phones, to try it out. */
export async function sendTestSummary(): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
  if (!isPushConfigured()) return { ok: false, error: "not_configured" };
  const ctx = await requireUser();
  const [{ locale }, today] = await Promise.all([getI18n(), getToday()]);
  const digest = await loadWeeklyDigest(today, locale, ctx);
  const res = await pushToUser(ctx.supabase, ctx.userId, { title: digest.title, body: digest.body, url: `/week?start=${digest.monday}` });
  return res.sent ? { ok: true, sent: res.sent } : { ok: false, error: "no_device" };
}
