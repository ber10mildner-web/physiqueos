"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { PHOTO_BUCKET } from "@/lib/account/export";
import { listUserPhotoPaths } from "@/lib/account/storage";
import { isDeleteConfirmation } from "@/lib/account/confirm";
import { accessToken, deauthorize } from "@/lib/strava/client";
import { cancelNow } from "@/lib/billing/stripe";

export type DeleteState = { error?: "confirm" | "server" | "failed" } | undefined;

/**
 * Deletes the signed-in user's account for good (Art. 17 GDPR): first all photos in
 * storage, then the auth user. Every table references auth.users with
 * "on delete cascade", so all rows go with it.
 */
export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  if (!isDeleteConfirmation(String(formData.get("confirm") ?? ""))) return { error: "confirm" };
  const { supabase, userId } = await requireUser();
  const admin = createAdminClient();
  if (!admin) return { error: "server" };
  try {
    const paths = await listUserPhotoPaths(admin, userId);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from(PHOTO_BUCKET).remove(paths.slice(i, i + 100));
      if (error) throw error;
    }
    // A running Visely Pro subscription must stop billing before the account goes.
    const { data: billing } = await admin.from("billing").select("subscription_id, status").eq("user_id", userId).maybeSingle();
    if (billing?.subscription_id && billing.status !== "canceled" && process.env.STRIPE_SECRET_KEY) await cancelNow(billing.subscription_id);
    // Revoke Visely's Strava access too (best effort; the connection row goes with the user).
    await accessToken(admin, userId)
      .then((token) => (token ? deauthorize(token) : undefined))
      .catch(() => undefined);
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
  } catch (e) {
    console.error("deleteAccount failed", e);
    return { error: "failed" };
  }
  await supabase.auth.signOut().catch(() => {});
  redirect("/login?deleted=1");
}
