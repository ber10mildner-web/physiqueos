"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelAtPeriodEnd } from "@/lib/billing/stripe";
import { sendEmail } from "@/lib/billing/email";

export type CancelState =
  | {
      done?: { ref: string; receivedAt: string; effectiveAt: string | null; outcome: "cancelled" | "not_found" | "manual"; kind: "ordinary" | "extraordinary"; email: string; emailSent: boolean };
      error?: string;
    }
  | undefined;

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().toLowerCase().max(254).email(),
  kind: z.enum(["ordinary", "extraordinary"]).default("ordinary"),
  reason: z.string().trim().max(2000).optional(),
  website: z.string().max(0).optional(),
});

const ENDED = new Set(["canceled", "incomplete_expired"]);

function berlin(iso: string, withTime = true): string {
  return new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "long", ...(withTime ? { timeStyle: "short" } : {}) });
}

/**
 * Cancellation without login (§ 312k BGB): identifies the contract by the
 * account e-mail (or the signed-in user), cancels it at Stripe to the end of
 * the paid period, keeps a record and confirms by e-mail when e-mail is set up.
 */
export async function submitCancellation(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "website") return { error: "Bitte versuch es noch einmal." };
    if (field === "name") return { error: "Bitte gib deinen Namen an." };
    return { error: "Bitte gib die E-Mail-Adresse deines Visely-Kontos an." };
  }
  const { name, email, kind } = parsed.data;
  const reason = kind === "extraordinary" ? parsed.data.reason || null : null;
  if (kind === "extraordinary" && !reason) return { error: "Für eine außerordentliche Kündigung gib bitte kurz den Grund an." };

  const admin = createAdminClient();
  if (!admin) return { error: "Der Server ist gerade nicht erreichbar. Bitte schreib uns per E-Mail (siehe Impressum)." };

  // Signed in? Then the user's own contract counts, whatever e-mail was typed.
  const { data: claims } = await (await createClient()).auth.getClaims();
  const sessionUser = (claims?.claims?.sub as string | undefined) ?? null;
  const query = admin.from("billing").select("user_id, subscription_id, status, current_period_end, cancel_at_period_end");
  const { data: rows } = sessionUser ? await query.eq("user_id", sessionUser) : await query.eq("email", email);
  const row = (rows ?? []).find((r) => r.subscription_id && !ENDED.has(r.status ?? "")) ?? null;

  let outcome: "cancelled" | "not_found" | "manual" = "not_found";
  let effectiveAt: string | null = null;
  if (row?.subscription_id) {
    try {
      effectiveAt = row.cancel_at_period_end ? row.current_period_end : await cancelAtPeriodEnd(admin, row.subscription_id);
      outcome = kind === "extraordinary" ? "manual" : "cancelled";
    } catch (e) {
      console.error("cancellation at Stripe failed", e);
      outcome = "manual";
    }
  }

  const { data: saved, error } = await admin
    .from("cancellation_requests")
    .insert({ user_id: row?.user_id ?? sessionUser, name, email, kind, reason, outcome, subscription_id: row?.subscription_id ?? null, effective_at: effectiveAt })
    .select("id, created_at")
    .single();
  if (error || !saved) {
    console.error("saving cancellation failed", error);
    return { error: "Das hat nicht geklappt. Bitte versuch es noch einmal oder schreib uns per E-Mail (siehe Impressum)." };
  }

  const ref = saved.id.slice(0, 8).toUpperCase();
  const lines = [
    `Hallo ${name},`,
    "",
    `wir haben deine Kündigung am ${berlin(saved.created_at)} Uhr erhalten (Vorgang ${ref}).`,
    `Art: ${kind === "ordinary" ? "ordentliche Kündigung zum nächstmöglichen Zeitpunkt" : "außerordentliche Kündigung"}`,
    outcome === "not_found"
      ? "Zu dieser E-Mail-Adresse haben wir kein laufendes Abo gefunden. Wir prüfen das von Hand und melden uns."
      : effectiveAt
        ? `Dein Visely-Pro-Abo endet am ${berlin(effectiveAt, false)}. Bis dahin kannst du Pro weiter nutzen, danach wird nichts mehr abgebucht.`
        : "Wir bearbeiten deine Kündigung von Hand und melden uns.",
    ...(kind === "extraordinary" ? ["Deinen Grund für die außerordentliche Kündigung prüfen wir und melden uns."] : []),
    "",
    "Viele Grüße",
    "Visely",
  ];
  const emailSent = await sendEmail(email, `Kündigungsbestätigung Visely Pro (${ref})`, lines.join("\n"), process.env.LEGAL_EMAIL?.trim() || null);

  return { done: { ref, receivedAt: saved.created_at, effectiveAt, outcome, kind, email, emailSent } };
}
