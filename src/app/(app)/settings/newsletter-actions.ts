"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { emailConfigured } from "@/lib/billing/email";
import { siteOrigin } from "@/lib/billing/server";
import { isAppAdmin } from "@/lib/admin";
import { CONSENT_TEXT_DE, CONSENT_TEXT_EN } from "@/lib/newsletter/mail";
import { sendConfirmation, sendNews, sendTest, sender } from "@/lib/newsletter/server";

export type NewsletterResult = { ok: true; status: "pending" | "none" } | { ok: false; error: "unavailable" | "mail" | "failed" };

/** Ticking the box: stores the consent (pending) and sends the confirmation e-mail (double opt-in). */
export async function subscribeNewsletter(): Promise<NewsletterResult> {
  // Needs Resend and the sender's address (Impressum) in every e-mail.
  if (!emailConfigured() || !sender().complete) return { ok: false, error: "unavailable" };
  const { supabase, email } = await requireUser();
  const { locale } = await getI18n();
  const en = locale === "en";
  if (!email) return { ok: false, error: "failed" };
  const { data: token, error } = await supabase.rpc("newsletter_subscribe", { p_consent_text: en ? CONSENT_TEXT_EN : CONSENT_TEXT_DE });
  if (error || !token) return { ok: false, error: error?.code === "PGRST202" ? "unavailable" : "failed" };
  const sent = await sendConfirmation(email, String(token), await siteOrigin(), en ? "en" : "de");
  if (!sent) return { ok: false, error: "mail" };
  await supabase.rpc("newsletter_mark_sent");
  revalidatePath("/settings/notifications");
  return { ok: true, status: "pending" };
}

export async function unsubscribeNewsletter(): Promise<NewsletterResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("newsletter_unsubscribe", { p_token: null });
  if (error) return { ok: false, error: "failed" };
  revalidatePath("/settings/notifications");
  return { ok: true, status: "none" };
}

export type SendResult = { ok: true; sent: number; failed: number; test?: boolean } | { ok: false; error: string };

/** Owner page: test mail to the owner, or the real send to everyone confirmed. */
export async function sendNewsletter(formData: FormData): Promise<SendResult> {
  if (!(await isAppAdmin())) return { ok: false, error: "Nur für den Betreiber." };
  if (!emailConfigured()) return { ok: false, error: "RESEND_API_KEY und EMAIL_FROM fehlen in Vercel." };
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (subject.length < 3 || subject.length > 150 || body.length < 10 || body.length > 20_000) return { ok: false, error: "Betreff (3–150 Zeichen) und Text (mind. 10 Zeichen) ausfüllen." };
  const origin = await siteOrigin();
  if (formData.get("mode") === "test") {
    const { email } = await requireUser();
    if (!email) return { ok: false, error: "Keine E-Mail-Adresse am Konto." };
    return (await sendTest(email, subject, body, origin)) ? { ok: true, sent: 1, failed: 0, test: true } : { ok: false, error: "Versand fehlgeschlagen (Resend)." };
  }
  // Advertising e-mails must name the sender with a postal address (Impressum).
  if (!sender().complete) return { ok: false, error: "Erst die Impressum-Angaben (LEGAL_NAME, LEGAL_STREET, LEGAL_CITY, LEGAL_EMAIL) in Vercel setzen." };
  if (formData.get("confirm") !== "yes") return { ok: false, error: "Bitte den Haken „Ja, an alle senden“ setzen." };
  try {
    const r = await sendNews(subject, body, origin);
    revalidatePath("/settings/newsletter");
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
