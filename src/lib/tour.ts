/**
 * The short app tour on the first visit of the start page. Pure (tested).
 * Each step points at one tab of the bottom bar (data-tour on its link) or,
 * without a target, shows centred. The training step depends on the sport type.
 */
import type { SportType } from "@/lib/sport";

/** sessionStorage key: "Später" was tapped, don't start the tour again in this app session. */
export const TOUR_SNOOZE_KEY = "visely-tour-later";

export const TOUR_TARGETS = ["home", "nutrition", "training", "body", "settings"] as const;
export type TourTarget = (typeof TOUR_TARGETS)[number];

export type TourStepKey = "intro" | TourTarget | "claude";
export type TrainingVariant = "gym" | "endurance" | "hybrid" | "general";

export interface TourStep {
  key: TourStepKey;
  /** The bottom bar tab to highlight; null = centred card. */
  target: TourTarget | null;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { key: "intro", target: null },
  { key: "home", target: "home" },
  { key: "nutrition", target: "nutrition" },
  { key: "training", target: "training" },
  { key: "body", target: "body" },
  { key: "settings", target: "settings" },
  { key: "claude", target: null },
];

/** In sport mode (no nutrition tab) the nutrition step is left out. */
export const TOUR_STEPS_SPORT: readonly TourStep[] = TOUR_STEPS.filter((s) => s.key !== "nutrition");

/** Which training text fits the user's sport (team sports and "not set" get the general one). */
export function trainingVariant(sport: SportType | null): TrainingVariant {
  return sport === "gym" || sport === "endurance" || sport === "hybrid" ? sport : "general";
}

/** Query parameter that replays the tour (link in Profile -> Help). */
export const TOUR_PARAM = "tour";
