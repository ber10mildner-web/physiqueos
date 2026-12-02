import "server-only";
/**
 * Web push (the weekly summary). The phone's browser hands us a push address
 * plus keys when the user switches the summary on; we send a short encrypted
 * message through the browser maker's push service (Apple, Google, Mozilla).
 * Free: no paid service involved. Needs the VAPID key pair in the environment
 * (see docs/SETUP.md).
 */
import webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

export const vapidPublicKey = () => process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const isPushConfigured = () => Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

let configured = false;
function setup() {
  if (configured) return;
  const email = process.env.LEGAL_EMAIL;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || (email ? `mailto:${email}` : (process.env.NEXT_PUBLIC_SITE_URL || "https://visely.de")), vapidPublicKey(), process.env.VAPID_PRIVATE_KEY!);
  configured = true;
}

export interface PushMessage {
  title: string;
  body: string;
  /** Page the notification opens. */
  url: string;
}

interface SubscriptionRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Sends to every saved phone/browser of the user. Subscriptions the push service
 * reports as gone (app removed, permission withdrawn) are deleted.
 * `supabase` is the user's own client or the admin client (then filtered by user id).
 */
export async function pushToUser(supabase: SupabaseClient, userId: string, msg: PushMessage): Promise<{ sent: number; failed: number }> {
  if (!isPushConfigured()) return { sent: 0, failed: 0 };
  setup();
  const { data, error } = await supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  if (error || !data?.length) return { sent: 0, failed: 0 };
  let sent = 0;
  let failed = 0;
  const gone: string[] = [];
  for (const s of data as SubscriptionRow[]) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 60 * 60 * 24, urgency: "normal" });
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) gone.push(s.id);
      else console.error("push failed", status);
      failed++;
    }
  }
  if (gone.length) await supabase.from("push_subscriptions").delete().in("id", gone).eq("user_id", userId);
  return { sent, failed };
}
