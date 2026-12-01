"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

/** Marks the first-start guide as done (finished or skipped) and opens the app. */
export async function finishOnboarding(next: "/" | "/settings/goals" = "/") {
  const { supabase, userId } = await requireUser();
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", userId);
  revalidatePath("/", "layout");
  redirect(next);
}
