import "server-only";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { emailConfigured } from "@/lib/billing/email";
import { legalOperator } from "@/lib/legal";
import { chunk, confirmationMail, newsMails, type Sender } from "./mail";

export type NewsletterStatus = "none" | "pending" | "confirmed" | "unavailable";

/** The signed-in user's subscription state. "unavailable" before the migration has run. */
export async function getNewsletterStatus(): Promise<NewsletterStatus> {
  // Switched on once Resend (RESEND_API_KEY, EMAIL_FROM) and the Impressum details (LEGAL_*) are set.
  if (!emailConfigured() || !sender().complete) return "unavailable";
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase.from("newsletter_subscribers").select("confirmed_at, unsubscribed_at").eq("user_id", userId).maybeSingle();
  if (error) return "unavailable";
  if (!data || data.unsubscribed_at) return "none";
  return data.confirmed_at ? "confirmed" : "pending";
}

export function sender(): { sender: Sender; complete: boolean } {
  const { operator: o, complete } = legalOperator();
  return { sender: { name: o.name, street: o.street, city: o.city, email: o.email }, complete };
}

export async function sendConfirmation(email: string, token: string, origin: string, locale: "de" | "en"): Promise<boolean> {
  const m = confirmationMail(origin, token, sender().sender, locale);
  return sendRaw([{ from: process.env.EMAIL_FROM!.trim(), to: [email], subject: m.subject, text: m.text }]);
}

/** Sends through Resend (batch endpoint, max 100 per request). */
async function sendRaw(list: { from: string; to: string[]; subject: string; text: string; headers?: Record<string, string> }[]): Promise<boolean> {
  if (!emailConfigured() || list.length === 0) return false;
  // Answers go to the operator's real address (the sending address may have no mailbox).
  const replyTo = process.env.LEGAL_EMAIL?.trim();
  const mails = replyTo ? list.map((m) => ({ ...m, reply_to: replyTo })) : list;
  try {
    const res = await fetch(mails.length === 1 ? "https://api.resend.com/emails" : "https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify(mails.length === 1 ? mails[0] : mails),
    });
    if (!res.ok) console.error("resend failed", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("resend failed", e);
    return false;
  }
}

/** Owner only: sends a news e-mail to all confirmed subscribers. Returns how many went out. */
export async function sendNews(subject: string, body: string, origin: string): Promise<{ sent: number; failed: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("newsletter_recipients");
  if (error) throw new Error(error.message);
  const recipients = (data ?? []) as { email: string; token: string }[];
  const mails = newsMails(process.env.EMAIL_FROM!.trim(), origin, subject, body, recipients, sender().sender);
  let sent = 0;
  let failed = 0;
  for (const batch of chunk(mails, 100)) {
    if (await sendRaw(batch)) sent += batch.length;
    else failed += batch.length;
  }
  await supabase.rpc("newsletter_log_send", { p_subject: subject, p_recipients: sent });
  return { sent, failed };
}

/** Owner only: the same e-mail to the owner's own address, without unsubscribe link. */
export async function sendTest(to: string, subject: string, body: string, origin: string): Promise<boolean> {
  const [m] = newsMails(process.env.EMAIL_FROM!.trim(), origin, `[Test] ${subject}`, body, [{ email: to, token: "" }], sender().sender);
  return sendRaw([{ ...m, text: m.text, headers: undefined }]);
}
