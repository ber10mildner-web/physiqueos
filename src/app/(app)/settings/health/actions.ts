"use server";
import { revalidatePath } from "next/cache";
import { saveDevicePayload, type DeviceSyncResult } from "@/lib/device-health/save";

/** Saves what the Visely app read from Apple Health / Health Connect (signed-in user only, RLS applies). */
export async function saveDeviceHealth(payload: unknown): Promise<DeviceSyncResult> {
  const res = await saveDevicePayload(payload);
  if (res.days || res.workouts || res.weights) revalidatePath("/", "layout");
  return res;
}
