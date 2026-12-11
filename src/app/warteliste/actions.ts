"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { cleanAnswers } from "./options";
import { cleanCampaign, cleanSource } from "@/lib/attribution";

export type WaitlistState = { ok?: true; error?: string } | undefined;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).email(),
  consent: z.literal("on"),
  source: z.string().optional(),
  campaign: z.string().optional(),
  ai_use: z.string().optional(),
  current_app: z.string().optional(),
  // Honeypot: hidden from people, bots tend to fill it in.
  website: z.string().max(0).optional(),
});

/** Adds an address to the public launch waitlist. Never reveals whether it was already on the list. */
export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.path[0];
    if (issue === "website") return { ok: true };
    if (issue === "consent") return { error: "Bitte bestätige kurz, dass wir dir schreiben dürfen." };
    return { error: "Das sieht nicht nach einer gültigen E-Mail-Adresse aus." };
  }
  const supabase = await createClient();
  const { aiUse, currentApp } = cleanAnswers(parsed.data.ai_use, parsed.data.current_app);
  const base = { p_email: parsed.data.email, p_source: cleanSource(parsed.data.source) ?? null };
  const answers = { ...base, p_ai_use: aiUse, p_current_app: currentApp };
  let { error } = await supabase.rpc("join_waitlist", { ...answers, p_campaign: cleanCampaign(parsed.data.campaign) ?? null });
  // Older databases: before the traffic-sources migration there is no campaign, before the
  // waitlist-questions migration the function only takes email and source.
  if (error?.code === "PGRST202") ({ error } = await supabase.rpc("join_waitlist", answers));
  if (error?.code === "PGRST202") ({ error } = await supabase.rpc("join_waitlist", base));
  if (error) {
    console.error("join_waitlist failed", error.message);
    return { error: "Das hat gerade nicht geklappt. Versuch es bitte gleich noch einmal." };
  }
  return { ok: true };
}
