import "server-only";
import { ctxOr, type Ctx } from "./core";

/**
 * Whether the user has finished or skipped the app tour. true before the
 * migration has run, so the tour never shows up on every visit.
 */
export async function getTourDone(ctx?: Ctx): Promise<boolean> {
  const { supabase, userId } = await ctxOr(ctx);
  const { data, error } = await supabase.from("profiles").select("tour_done_at").eq("id", userId).maybeSingle();
  if (error || !data) return true;
  return Boolean(data.tour_done_at);
}

export async function markTourDone(ctx?: Ctx): Promise<void> {
  const { supabase, userId } = await ctxOr(ctx);
  await supabase.from("profiles").update({ tour_done_at: new Date().toISOString() }).eq("id", userId).is("tour_done_at", null);
}
