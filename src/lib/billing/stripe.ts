import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { planForPrice } from "./plan";

/**
 * Minimal Stripe client over fetch (no SDK). Visely sells through Stripe
 * Managed Payments: Stripe/Link is the merchant of record and handles VAT,
 * receipts, refunds and disputes. We only start checkouts, open the customer
 * portal, cancel, and mirror the subscription into public.billing.
 */
const API = "https://api.stripe.com/v1";
const VERSION = "2025-03-31.basil";

type Params = Record<string, string | number | boolean | null | undefined>;

function form(params: Params): string {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined) body.append(k, String(v));
  return body.toString();
}

export async function stripe<T = Record<string, unknown>>(method: "GET" | "POST" | "DELETE", path: string, params: Params = {}): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new Error("STRIPE_SECRET_KEY missing");
  const query = method === "GET" && Object.keys(params).length ? `?${form(params)}` : "";
  const res = await fetch(`${API}${path}${query}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Stripe-Version": VERSION, ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: method === "POST" ? form(params) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${data.error?.message ?? "request failed"}`);
  return data;
}

/**
 * Checks the Stripe-Signature header (HMAC-SHA256 over "<t>.<body>").
 * Rejects events older than `toleranceSec` against replays.
 */
export function verifyStripeSignature(body: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300): boolean {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(t) || sigs.length === 0 || Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${body}`).digest("hex"));
  return sigs.some((s) => {
    const b = Buffer.from(s ?? "");
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}

interface StripeSubscription {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end?: number;
  metadata?: Record<string, string>;
  items?: { data?: { current_period_end?: number; price?: { id?: string } }[] };
}

/** Fetches the subscription from Stripe (source of truth) and writes it to public.billing. */
export async function syncSubscription(admin: SupabaseClient, subscriptionId: string, userIdHint?: string | null): Promise<void> {
  const sub = await stripe<StripeSubscription>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const item = sub.items?.data?.[0];
  // Since API version "basil" the period end sits on the subscription item.
  const periodEnd = item?.current_period_end ?? sub.current_period_end ?? null;
  let userId = sub.metadata?.user_id || userIdHint || null;
  if (!userId) {
    const { data } = await admin.from("billing").select("user_id").eq("customer_id", sub.customer).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) throw new Error(`no Visely user for subscription ${sub.id}`);
  const { error } = await admin.from("billing").upsert(
    {
      user_id: userId,
      customer_id: sub.customer,
      subscription_id: sub.id,
      status: sub.status,
      plan: planForPrice(item?.price?.id, process.env),
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: sub.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
}

/** Cancels to the end of the paid period (ordinary cancellation). Returns that end. */
export async function cancelAtPeriodEnd(admin: SupabaseClient, subscriptionId: string): Promise<string | null> {
  await stripe("POST", `/subscriptions/${encodeURIComponent(subscriptionId)}`, { cancel_at_period_end: true });
  await syncSubscription(admin, subscriptionId);
  const { data } = await admin.from("billing").select("current_period_end").eq("subscription_id", subscriptionId).maybeSingle();
  return data?.current_period_end ?? null;
}

/** Ends the subscription right away (account deletion). Best effort for the caller. */
export async function cancelNow(subscriptionId: string): Promise<void> {
  await stripe("DELETE", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
}
