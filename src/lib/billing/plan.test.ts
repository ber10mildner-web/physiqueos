import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { billingConfigured, planForPrice, remainingTrialEnd, resolvePlan, type BillingRow } from "./plan";
import { verifyStripeSignature } from "./stripe";

const now = new Date("2026-12-05T12:00:00Z");
const row = (r: Partial<BillingRow>): BillingRow => ({
  comp: false,
  trial_ends_at: null,
  status: null,
  plan: null,
  current_period_end: null,
  cancel_at_period_end: false,
  subscription_id: null,
  ...r,
});

describe("resolvePlan", () => {
  it("gives everyone Pro while billing is off", () => {
    expect(resolvePlan(null, now, false)).toMatchObject({ pro: true, reason: "billing_off" });
    expect(resolvePlan(row({}), now, false).pro).toBe(true);
  });

  it("comp accounts keep Pro for good", () => {
    expect(resolvePlan(row({ comp: true, trial_ends_at: "2026-01-01T00:00:00Z" }), now, true)).toMatchObject({ pro: true, reason: "comp" });
  });

  it("counts trial days and ends the trial", () => {
    const trial = resolvePlan(row({ trial_ends_at: "2026-12-10T12:00:00Z" }), now, true);
    expect(trial).toMatchObject({ pro: true, reason: "trial", trialDaysLeft: 5 });
    expect(resolvePlan(row({ trial_ends_at: "2026-12-01T00:00:00Z" }), now, true)).toMatchObject({ pro: false, reason: "free" });
  });

  it("active, trialing and past_due subscriptions have Pro", () => {
    for (const status of ["active", "trialing", "past_due"]) {
      expect(resolvePlan(row({ status, subscription_id: "sub_1" }), now, true)).toMatchObject({ pro: true, reason: "subscription" });
    }
  });

  it("a cancelled subscription keeps Pro until the paid period ends", () => {
    expect(resolvePlan(row({ status: "canceled", subscription_id: "sub_1", current_period_end: "2026-12-20T00:00:00Z" }), now, true).pro).toBe(true);
    expect(resolvePlan(row({ status: "canceled", subscription_id: "sub_1", current_period_end: "2026-12-01T00:00:00Z" }), now, true).pro).toBe(false);
    expect(resolvePlan(row({ status: "unpaid", subscription_id: "sub_1" }), now, true).pro).toBe(false);
  });

  it("no row means free once billing is on", () => {
    expect(resolvePlan(null, now, true)).toMatchObject({ pro: false, reason: "free" });
  });
});

describe("billing config", () => {
  const full = { BILLING_ENABLED: "true", STRIPE_SECRET_KEY: "sk", STRIPE_WEBHOOK_SECRET: "wh", STRIPE_PRICE_MONTHLY: "price_m", STRIPE_PRICE_YEARLY: "price_y" };
  it("needs the switch and every key", () => {
    expect(billingConfigured(full)).toBe(true);
    expect(billingConfigured({ ...full, BILLING_ENABLED: "false" })).toBe(false);
    expect(billingConfigured({ ...full, STRIPE_WEBHOOK_SECRET: "" })).toBe(false);
    expect(billingConfigured({})).toBe(false);
  });
  it("maps price IDs to plans", () => {
    expect(planForPrice("price_y", full)).toBe("yearly");
    expect(planForPrice("price_x", full)).toBe(null);
  });
  it("keeps only trial rests Stripe accepts (> 48 h)", () => {
    expect(remainingTrialEnd("2026-12-10T12:00:00Z", now)).toBe(Math.floor(Date.parse("2026-12-10T12:00:00Z") / 1000));
    expect(remainingTrialEnd("2026-12-06T12:00:00Z", now)).toBe(null);
    expect(remainingTrialEnd(null, now)).toBe(null);
  });
});

describe("verifyStripeSignature", () => {
  const secret = "whsec_test";
  const body = '{"id":"evt_1"}';
  const t = 1_800_000_000;
  const sig = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  it("accepts a valid signature", () => {
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, t + 10)).toBe(true);
  });
  it("rejects wrong body, wrong secret, old events and missing headers", () => {
    expect(verifyStripeSignature(body + " ", `t=${t},v1=${sig}`, secret, t)).toBe(false);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, "other", t)).toBe(false);
    expect(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, t + 1000)).toBe(false);
    expect(verifyStripeSignature(body, null, secret, t)).toBe(false);
  });
});
