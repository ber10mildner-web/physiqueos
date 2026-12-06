import { createAdminClient } from "@/lib/supabase/admin";
import { syncSubscription, verifyStripeSignature } from "@/lib/billing/stripe";

/**
 * Stripe webhook: https://<app>/api/billing/webhook
 * Events: checkout.session.completed, customer.subscription.created/updated/deleted.
 * The payload is only a hint: the subscription is always re-read from Stripe.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const admin = createAdminClient();
  if (!secret || !admin) return new Response("not configured", { status: 503 });

  const body = await req.text();
  if (!verifyStripeSignature(body, req.headers.get("stripe-signature"), secret)) return new Response("bad signature", { status: 400 });

  const event = JSON.parse(body) as { type: string; data: { object: Record<string, unknown> } };
  const obj = event.data.object;
  try {
    if (event.type === "checkout.session.completed") {
      const userId = typeof obj.client_reference_id === "string" ? obj.client_reference_id : null;
      if (userId && typeof obj.customer === "string") {
        // remember the customer first, so later events find the user
        await admin.from("billing").upsert({ user_id: userId, customer_id: obj.customer, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      }
      if (typeof obj.subscription === "string") await syncSubscription(admin, obj.subscription, userId);
    } else if (event.type.startsWith("customer.subscription.") && typeof obj.id === "string") {
      await syncSubscription(admin, obj.id);
    }
  } catch (e) {
    console.error("billing webhook failed", event.type, e);
    // 500 makes Stripe retry later
    return new Response("error", { status: 500 });
  }
  return Response.json({ received: true });
}
