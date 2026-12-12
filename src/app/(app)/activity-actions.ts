"use server";
import { createClient } from "@/lib/supabase/server";

/**
 * Marks today as a day on which this account used Visely (for the owner dashboard).
 * Only the day is stored, nothing about what was done. Silent before the migration exists.
 */
export async function touchActivity() {
  const supabase = await createClient();
  await supabase.rpc("touch_activity");
}
