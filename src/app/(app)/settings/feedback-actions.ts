"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

export type FeedbackState = { ok?: true; error?: "empty" | "failed" } | undefined;

const schema = z.object({
  message: z.string().trim().min(1).max(2000),
  page: z.string().trim().max(200).optional(),
});

/** Stores a tester's feedback. Leo reads it in Supabase (table "feedback"). */
export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const parsed = schema.safeParse({ message: formData.get("message") ?? "", page: formData.get("page") ?? undefined });
  if (!parsed.success) return { error: "empty" };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("feedback").insert({ user_id: userId, message: parsed.data.message, page: parsed.data.page || null });
  if (error) {
    console.error("sendFeedback failed", error.message);
    return { error: "failed" };
  }
  return { ok: true };
}
