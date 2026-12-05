/**
 * Small pure helpers for recipe ideas written for a Thermomix (or a similar
 * cooking food processor). No data imports, so client components can use them.
 */

/** One Thermomix setting: time, optional temperature, optional reverse, speed. */
export interface TmSetting {
  sec?: number;
  min?: number;
  /** °C, or "varoma" for the steaming temperature. */
  temp?: number | "varoma";
  /** Counter-clockwise operation (blade does not cut), for stirring meat, rice, lentils. */
  reverse?: boolean;
  /** 1–10, "spoon" = the gentle stir setting. */
  speed: number | "spoon";
}

/** "5 Sek. / Stufe 5", "20 Min. / 100 °C / Linkslauf / Sanftrührstufe", "25 Min. / Varoma / Stufe 1". */
export function formatTm(s: TmSetting, locale: "de" | "en"): string {
  const de = locale === "de";
  const parts: string[] = [];
  if (s.min) parts.push(de ? `${s.min} Min.` : `${s.min} min`);
  if (s.sec) parts.push(de ? `${s.sec} Sek.` : `${s.sec} sec`);
  if (s.temp !== undefined) parts.push(s.temp === "varoma" ? "Varoma" : `${s.temp} °C`);
  if (s.reverse) parts.push(de ? "Linkslauf" : "reverse");
  parts.push(s.speed === "spoon" ? (de ? "Sanftrührstufe" : "gentle stir") : de ? `Stufe ${s.speed}` : `speed ${s.speed}`);
  return parts.join(" / ");
}

/**
 * Step texts may name an amount that changes with the number of servings as
 * {{280}} (grams for the recipe's own servings). Replaced with the scaled amount.
 */
export function renderStep(template: string, factor: number): string {
  return template.replace(/\{\{(\d+(?:\.\d+)?)\}\}/g, (_, g: string) => `${scaledGrams(Number(g), factor)} g`);
}

/** Scaled grams, rounded to 5 g above 50 g (nobody weighs 283 g of rice), else to 1 g. */
export function scaledGrams(g: number, factor: number): number {
  const v = g * factor;
  return v >= 50 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v));
}

/** Recipe ideas with at least this many servings count as "for the family". */
export const FAMILY_SERVINGS = 4;

/** Scaled ingredient amount: whole grams from 20 g, one decimal below (spices, salt). */
export function scaleAmount(amount: number, factor: number): number {
  if (factor === 1) return amount;
  const v = amount * factor;
  return v >= 20 ? Math.round(v) : Math.round(v * 10) / 10;
}
