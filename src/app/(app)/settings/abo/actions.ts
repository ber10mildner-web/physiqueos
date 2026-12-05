"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { billingOn, getBillingRow, isFounder, siteOrigin } from "@/lib/billing/server";
import { stripe } from "@/lib/billing/stripe";
import { isPlanKey, PLANS, remainingTrialEnd } from "@/lib/billing/plan";

/** Starts a Stripe Checkout (Managed Payments) for the chosen plan and sends the user there. */
export async function startCheckout(formData: FormData) {
  const plan = formData.get("plan");
  if (!billingOn() || !isPlanKey(plan)) redirect("/settings/abo");
  const { userId, email } = await requireUser();
  if (plan === "founder" && !(await isFounder(email))) redirect("/settings/abo");
  const price = process.env[PLANS[plan].priceEnv]?.trim();
  if (!price) redirect("/settings/abo?status=error");

  const row = await getBillingRow(userId);
  const origin = await siteOrigin();
  let url: string | null = null;
  try {
    const admin = createAdminClient();
    // Store the account e-mail, so the public cancellation page can find this contract.
    if (admin && email) await admin.from("billing").upsert({ user_id: userId, email: email.toLowerCase(), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    const trialEnd = remainingTrialEnd(row?.trial_ends_at ?? null, new Date());
    const session = await stripe<{ url: string }>("POST", "/checkout/sessions", {
      mode: "subscription",
      "managed_payments[enabled]": true,
      "line_items[0][price]": price,
      "line_items[0][quantity]": 1,
      client_reference_id: userId,
      "subscription_data[metadata][user_id]": userId,
      ...(trialEnd ? { "subscription_data[trial_end]": trialEnd } : {}),
      ...(row?.customer_id ? { customer: row.customer_id } : email ? { customer_email: email } : {}),
      locale: "auto",
      success_url: `${origin}/settings/abo?status=success`,
      cancel_url: `${origin}/settings/abo?status=canceled`,
    });
    url = session.url;
  } catch (e) {
    console.error("startCheckout failed", e);
  }
  redirect(url ?? "/settings/abo?status=error");
}

/** Opens the Stripe customer portal (payment method, invoices, plan change, cancel). */
export async function openPortal() {
  const { userId } = await requireUser();
  const row = await getBillingRow(userId);
  if (!billingOn() || !row?.customer_id) redirect("/settings/abo");
  let url: string | null = null;
  try {
    const session = await stripe<{ url: string }>("POST", "/billing_portal/sessions", { customer: row.customer_id, return_url: `${await siteOrigin()}/settings/abo` });
    url = session.url;
  } catch (e) {
    console.error("openPortal failed", e);
    // Customers of Managed Payments can always manage their orders at Link.
    url = "https://app.link.com";
  }
  redirect(url);
}
