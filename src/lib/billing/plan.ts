/**
 * Visely Pro: who has it. Pure logic, no I/O (tested in plan.test.ts).
 *
 * While billing is switched off (BILLING_ENABLED not "true", or Stripe keys
 * missing) everybody has every feature, exactly as before.
 */

export type PlanKey = "monthly" | "yearly" | "founder";

/** Prices as shown in the app. The real charge comes from the Stripe price IDs: keep both in step. */
export const PLANS: Record<PlanKey, { cents: number; interval: "month" | "year"; priceEnv: string }> = {
  monthly: { cents: 399, interval: "month", priceEnv: "STRIPE_PRICE_MONTHLY" },
  yearly: { cents: 2999, interval: "year", priceEnv: "STRIPE_PRICE_YEARLY" },
  founder: { cents: 1999, interval: "year", priceEnv: "STRIPE_PRICE_FOUNDER" },
};

/** First N people on the waitlist get the founder price. */
export const FOUNDER_SPOTS = 100;
export const TRIAL_DAYS = 14;

export interface BillingRow {
  comp: boolean;
  trial_ends_at: string | null;
  status: string | null;
  plan: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  customer_id?: string | null;
  subscription_id?: string | null;
}

export type PlanReason = "billing_off" | "comp" | "subscription" | "trial" | "free";

export interface PlanState {
  pro: boolean;
  reason: PlanReason;
  /** Only for reason "trial": when it ends. */
  trialEndsAt: string | null;
  /** Days left in the trial, rounded up. */
  trialDaysLeft: number | null;
  subscription: { status: string; plan: PlanKey | null; periodEnd: string | null; cancelAtPeriodEnd: boolean } | null;
}

// past_due: the card failed, Stripe retries for a while; keep Pro during that grace time.
const ACTIVE = new Set(["active", "trialing", "past_due"]);

export function isPlanKey(v: unknown): v is PlanKey {
  return v === "monthly" || v === "yearly" || v === "founder";
}

export function resolvePlan(row: BillingRow | null, now: Date, billingOn: boolean): PlanState {
  const subscription =
    row?.status && row.subscription_id !== null
      ? { status: row.status, plan: isPlanKey(row.plan) ? row.plan : null, periodEnd: row.current_period_end, cancelAtPeriodEnd: row.cancel_at_period_end }
      : null;
  const base = { trialEndsAt: null, trialDaysLeft: null, subscription };
  if (!billingOn) return { ...base, pro: true, reason: "billing_off" };
  if (row?.comp) return { ...base, pro: true, reason: "comp" };
  if (row?.status && ACTIVE.has(row.status)) return { ...base, pro: true, reason: "subscription" };
  // A cancelled subscription keeps Pro until the paid period is over.
  if (row?.status && row.current_period_end && new Date(row.current_period_end) > now) return { ...base, pro: true, reason: "subscription" };
  if (row?.trial_ends_at) {
    const end = new Date(row.trial_ends_at);
    if (end > now) {
      return { ...base, pro: true, reason: "trial", trialEndsAt: row.trial_ends_at, trialDaysLeft: Math.ceil((end.getTime() - now.getTime()) / 86_400_000) };
    }
  }
  return { ...base, pro: false, reason: "free" };
}

/** Which plan a Stripe price ID belongs to (from the env values). */
export function planForPrice(priceId: string | null | undefined, env: Record<string, string | undefined>): PlanKey | null {
  if (!priceId) return null;
  for (const [key, p] of Object.entries(PLANS)) if (env[p.priceEnv]?.trim() === priceId) return key as PlanKey;
  return null;
}

/** Billing is live only when switched on AND everything it needs is set. */
export function billingConfigured(env: Record<string, string | undefined>): boolean {
  if (env.BILLING_ENABLED?.trim() !== "true") return false;
  return Boolean(env.STRIPE_SECRET_KEY?.trim() && env.STRIPE_WEBHOOK_SECRET?.trim() && env.STRIPE_PRICE_MONTHLY?.trim() && env.STRIPE_PRICE_YEARLY?.trim());
}

/** Stripe needs a trial end at least 48 h ahead; shorter rests are dropped (the user pays now). */
export function remainingTrialEnd(trialEndsAt: string | null, now: Date): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt).getTime();
  return end - now.getTime() > 49 * 3_600_000 ? Math.floor(end / 1000) : null;
}

export function formatEuro(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
}
