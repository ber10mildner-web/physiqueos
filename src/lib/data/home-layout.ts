import "server-only";
import { ctxOr, type Ctx } from "./core";
import type { Result } from "./mutations";
import { HOME_CARDS, parseHomeLayout, type HomeLayout } from "@/lib/home-cards";

/** The user's start page layout; null (Visely's default) before the migration has run or when never changed. */
export async function getHomeLayout(ctx?: Ctx): Promise<HomeLayout | null> {
  const { supabase, userId } = await ctxOr(ctx);
  const { data, error } = await supabase.from("profiles").select("home_layout").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  return parseHomeLayout(data.home_layout);
}

/** Saves the layout; null resets to Visely's default. */
export async function saveHomeLayout(layout: HomeLayout | null, ctx?: Ctx): Promise<Result> {
  const clean = layout ? parseHomeLayout(layout) : null;
  if (layout && clean && clean.order.length > HOME_CARDS.length) return { ok: false, error: "invalid" };
  const { supabase, userId } = await ctxOr(ctx);
  const { error } = await supabase.from("profiles").update({ home_layout: clean }).eq("id", userId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
