"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { saveDevicePayload, type DeviceSyncResult } from "@/lib/device-health/save";

/** Saves what the Visely app read from Apple Health / Health Connect (signed-in user only, RLS applies). */
export async function saveDeviceHealth(payload: unknown): Promise<DeviceSyncResult> {
  const res = await saveDevicePayload(payload);
  if (res.days || res.workouts || res.weights) revalidatePath("/", "layout");
  return res;
}

/** Connecting the phone turns on the sleep & watch data display (Extras), so the imported values show up. */
export async function enableHealthDisplay(): Promise<void> {
  const { supabase, userId } = await requireUser();
  await supabase.from("profiles").update({ show_health: true }).eq("id", userId);
  revalidatePath("/", "layout");
}
