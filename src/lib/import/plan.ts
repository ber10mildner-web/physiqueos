/**
 * Import of history from other apps (MyFitnessPal, Cronometer, Lose It, Yazio …)
 * through Claude: the user uploads their export to Claude, Claude reads it and
 * sends weights and daily totals in bulk. These pure helpers decide what gets
 * written; the database calls live in lib/data/import.ts.
 */
import { sanitizeNutrients, type NutrientMap } from "@/lib/nutrition/nutrients";

/** Marks diary entries that came from an import (source "custom", source_id "import:<app>"). */
export const IMPORT_PREFIX = "import:";

export const MEALS = ["breakfast", "pre_workout", "lunch", "post_workout", "dinner", "snack"] as const;
export type Meal = (typeof MEALS)[number];

/** "MyFitnessPal" → "myfitnesspal", for the source_id. */
export function appSlug(app: string): string {
  return app.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "app";
}

export type WeightRow = { date: string; weight_kg: number };

/**
 * One weight per day: later rows for the same date win. Days that already have
 * a weight in Visely are kept unless overwrite is set.
 */
export function planWeights(rows: WeightRow[], existing: Set<string>, overwrite: boolean) {
  const byDate = new Map<string, number>();
  for (const r of rows) byDate.set(r.date, Math.round(r.weight_kg * 100) / 100);
  const write: WeightRow[] = [];
  const skipped: string[] = [];
  for (const [date, weight_kg] of [...byDate].sort(([a], [b]) => a.localeCompare(b))) {
    if (!overwrite && existing.has(date)) skipped.push(date);
    else write.push({ date, weight_kg });
  }
  return { write, skipped };
}

export type TotalsRow = { date: string; meal?: Meal; nutrients: Record<string, number | undefined> };
export type PlannedEntry = { date: string; meal: Meal; nutrients: NutrientMap };

/**
 * Daily (or per-meal) totals become one diary entry each, 100 g with the totals
 * as "per 100 g" values, so every existing total, average and the measured
 * maintenance calories work without special cases.
 *
 * Days the user already logged in Visely are skipped (never double-counted).
 * Days imported before are replaced, so a repeated import doesn't duplicate.
 * Rows without a meal go to the default slot; the same date+meal twice: the later row wins.
 */
export function planDayTotals(rows: TotalsRow[], ownDates: Set<string>, defaultMeal: Meal = "snack") {
  const byKey = new Map<string, PlannedEntry>();
  const empty: string[] = [];
  for (const r of rows) {
    const nutrients = sanitizeNutrients(r.nutrients);
    if (!nutrients.energy_kcal) {
      empty.push(r.date);
      continue;
    }
    const meal = r.meal ?? defaultMeal;
    byKey.set(`${r.date}|${meal}`, { date: r.date, meal, nutrients });
  }
  const write: PlannedEntry[] = [];
  const skipped = new Set<string>();
  for (const e of [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date) || MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal))) {
    if (ownDates.has(e.date)) skipped.add(e.date);
    else write.push(e);
  }
  return { write, skippedLoggedDays: [...skipped], emptyRows: [...new Set(empty)] };
}

/** Ranges like "2025-01-03 … 2025-02-10" for a short answer instead of hundreds of dates. */
export function summarizeDates(dates: string[], max = 10): string[] {
  const sorted = [...new Set(dates)].sort();
  if (sorted.length <= max) return sorted;
  return [...sorted.slice(0, max), `… and ${sorted.length - max} more`];
}
