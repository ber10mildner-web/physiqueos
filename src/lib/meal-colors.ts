import type { MealSlot } from "@/lib/data/types";

/** One colour per meal, so the sections of the day are easy to tell apart. */
export const MEAL_COLORS: Record<MealSlot, string> = {
  breakfast: "#c9a15b", // sand
  pre_workout: "#7e9c80", // sage
  lunch: "#c27a55", // terracotta
  post_workout: "#6f8bb0", // slate blue
  dinner: "#9a7fa8", // mauve
  snack: "#5e9c98", // teal
};

/** A colour mixed with transparency, e.g. for tinted backgrounds. */
export const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
