import "server-only";
/** Bulk writes for importing history from other apps (via Claude). See lib/import/plan.ts. */
import { ctxOr, type Ctx } from "./core";
import type { Result } from "./mutations";
import { IMPORT_PREFIX, appSlug, planDayTotals, planWeights, type Meal, type TotalsRow, type WeightRow } from "@/lib/import/plan";

const range = (dates: string[]) => {
  const sorted = [...dates].sort();
  return { from: sorted[0], to: sorted[sorted.length - 1] };
};

export async function importWeights(rows: WeightRow[], overwrite: boolean, ctx?: Ctx): Promise<Result<{ written: number; skipped: string[] }>> {
  if (!rows.length) return { ok: true, written: 0, skipped: [] };
  const { supabase, userId } = await ctxOr(ctx);
  const { from, to } = range(rows.map((r) => r.date));
  const { data, error } = await supabase.from("weight_entries").select("entry_date").eq("user_id", userId).gte("entry_date", from).lte("entry_date", to);
  if (error) return { ok: false, error: error.message };
  const plan = planWeights(rows, new Set((data ?? []).map((r) => r.entry_date as string)), overwrite);
  if (plan.write.length) {
    const { error: e } = await supabase
      .from("weight_entries")
      .upsert(plan.write.map((w) => ({ user_id: userId, entry_date: w.date, weight_kg: w.weight_kg, note: null })), { onConflict: "user_id,entry_date" });
    if (e) return { ok: false, error: e.message };
  }
  return { ok: true, written: plan.write.length, skipped: plan.skipped };
}

export async function importDayTotals(
  input: { app: string; rows: TotalsRow[]; defaultMeal?: Meal },
  ctx?: Ctx,
): Promise<Result<{ written: number; days: number; replaced: number; skippedLoggedDays: string[]; emptyRows: string[] }>> {
  if (!input.rows.length) return { ok: true, written: 0, days: 0, replaced: 0, skippedLoggedDays: [], emptyRows: [] };
  const { supabase, userId } = await ctxOr(ctx);
  const { from, to } = range(input.rows.map((r) => r.date));
  const { data, error } = await supabase.from("diary_entries").select("id, entry_date, source, source_id").eq("user_id", userId).gte("entry_date", from).lte("entry_date", to);
  if (error) return { ok: false, error: error.message };
  const isImport = (r: { source: string; source_id: string | null }) => r.source === "custom" && (r.source_id ?? "").startsWith(IMPORT_PREFIX);
  const own = new Set((data ?? []).filter((r) => !isImport(r)).map((r) => r.entry_date as string));
  const plan = planDayTotals(input.rows, own, input.defaultMeal);

  // Replace earlier imports of the days that are written now (any app), so re-importing never doubles.
  const days = new Set(plan.write.map((e) => e.date));
  const old = (data ?? []).filter((r) => isImport(r) && days.has(r.entry_date as string)).map((r) => r.id as string);
  for (let i = 0; i < old.length; i += 200) {
    const { error: e } = await supabase.from("diary_entries").delete().eq("user_id", userId).in("id", old.slice(i, i + 200));
    if (e) return { ok: false, error: e.message };
  }

  const app = input.app.trim().slice(0, 60) || "Import";
  const records = plan.write.map((e) => ({
    user_id: userId,
    entry_date: e.date,
    meal: e.meal,
    food_id: null,
    food_name: `Import aus ${app}`,
    food_brand: "Import",
    source: "custom",
    source_id: `${IMPORT_PREFIX}${appSlug(app)}`,
    nutrients_per_100g: e.nutrients,
    amount_g: 100,
  }));
  for (let i = 0; i < records.length; i += 500) {
    const { error: e } = await supabase.from("diary_entries").insert(records.slice(i, i + 500));
    if (e) return { ok: false, error: e.message };
  }
  return { ok: true, written: records.length, days: days.size, replaced: old.length, skippedLoggedDays: plan.skippedLoggedDays, emptyRows: plan.emptyRows };
}
