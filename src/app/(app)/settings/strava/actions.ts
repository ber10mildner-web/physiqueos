"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { accessToken, deauthorize } from "@/lib/strava/client";

/** Revokes access at Strava and deletes the connection (Visely keeps no other Strava data). */
export async function disconnectStrava(): Promise<{ ok: boolean }> {
  const { userId } = await requireUser();
  const admin = createAdminClient();
  if (!admin) return { ok: false };
  try {
    const token = await accessToken(admin, userId);
    if (token) await deauthorize(token);
  } catch {
    // Token already invalid (revoked on Strava's side): just delete the row.
  }
  const { error } = await admin.from("strava_connections").delete().eq("user_id", userId);
  revalidatePath("/", "layout");
  return { ok: !error };
}
