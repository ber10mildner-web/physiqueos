import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { billingConfigured, FOUNDER_SPOTS, resolvePlan, type BillingRow, type PlanState } from "./plan";

const COLUMNS = "comp, trial_ends_at, status, plan, current_period_end, cancel_at_period_end, customer_id, subscription_id";

export const billingOn = () => billingConfigured(process.env);

/** Plan of the signed-in user (once per request). */
export const getPlan = cache(async (): Promise<PlanState> => {
  if (!billingOn()) return resolvePlan(null, new Date(), false);
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("billing").select(COLUMNS).eq("user_id", userId).maybeSingle();
  return resolvePlan((data as BillingRow | null) ?? null, new Date(), true);
});

/** Plan of any user, for server code that runs without a session (Claude connector). */
export async function getPlanFor(admin: SupabaseClient, userId: string): Promise<PlanState> {
  if (!billingOn()) return resolvePlan(null, new Date(), false);
  const { data } = await admin.from("billing").select(COLUMNS).eq("user_id", userId).maybeSingle();
  return resolvePlan((data as BillingRow | null) ?? null, new Date(), true);
}

export async function getBillingRow(userId: string): Promise<BillingRow | null> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("billing").select(COLUMNS).eq("user_id", userId).maybeSingle();
  return (data as BillingRow | null) ?? null;
}

/** Founder price: e-mail among the first FOUNDER_SPOTS waitlist sign-ups, and a founder price set. */
export async function isFounder(email: string | null): Promise<boolean> {
  if (!email || !process.env.STRIPE_PRICE_FOUNDER?.trim()) return false;
  const admin = createAdminClient();
  if (!admin) return false;
  const { data } = await admin.from("waitlist").select("email").order("created_at", { ascending: true }).limit(FOUNDER_SPOTS);
  return (data ?? []).some((r) => r.email === email.trim().toLowerCase());
}

export async function siteOrigin(): Promise<string> {
  const h = await headers();
  return (process.env.NEXT_PUBLIC_SITE_URL || h.get("origin") || `https://${h.get("host")}`).replace(/\/$/, "");
}
