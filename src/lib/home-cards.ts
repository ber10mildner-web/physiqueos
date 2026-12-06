/**
 * Cards of the start page: Visely's default order per kind of sport, and the
 * user's own layout on top (order and hidden cards). Pure (tested).
 */
import type { SportType } from "@/lib/sport";

export const HOME_CARDS = ["goal", "tips", "summary", "training", "recovery", "volume", "actions", "note", "burn", "water", "week", "learn", "gaps", "weight", "coach", "checkin", "planCheck", "claude"] as const;
export type HomeCard = (typeof HOME_CARDS)[number];

export interface HomeLayout {
  order: HomeCard[];
  hidden: HomeCard[];
}

const isCard = (v: unknown): v is HomeCard => typeof v === "string" && (HOME_CARDS as readonly string[]).includes(v);

/**
 * Visely's order, following the kind of sport (Settings > Sport & Ziel).
 * The weekly check-in and plan check only show on Sundays/Mondays but keep a
 * fixed slot, so no card ever jumps to the top on a certain weekday.
 */
export function defaultOrder(sport: SportType | null): HomeCard[] {
  if (sport === "endurance" || sport === "team")
    return ["goal", "recovery", "tips", "training", "volume", "summary", "actions", "note", "burn", "water", "week", "learn", "gaps", "weight", "coach", "checkin", "planCheck", "claude"];
  if (sport === "hybrid") return ["goal", "tips", "summary", "training", "recovery", "volume", "actions", "note", "burn", "water", "week", "learn", "gaps", "weight", "coach", "checkin", "planCheck", "claude"];
  return ["summary", "tips", "actions", "goal", "note", "training", "recovery", "burn", "water", "week", "learn", "gaps", "weight", "volume", "coach", "checkin", "planCheck", "claude"];
}

/** Reads a stored layout; anything unknown is dropped, null when nothing usable is stored. */
export function parseHomeLayout(raw: unknown): HomeLayout | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { order?: unknown; hidden?: unknown };
  const order = Array.isArray(r.order) ? [...new Set(r.order.filter(isCard))] : [];
  const hidden = Array.isArray(r.hidden) ? [...new Set(r.hidden.filter(isCard))] : [];
  return order.length || hidden.length ? { order, hidden } : null;
}

/**
 * The cards to show, in order. The user's order wins; cards they never placed
 * (e.g. new ones) keep their default position after the card they follow.
 */
export function homeOrder(sport: SportType | null, layout: HomeLayout | null): HomeCard[] {
  const base = defaultOrder(sport);
  if (!layout) return base;
  const out = [...layout.order];
  for (const c of base) {
    if (out.includes(c)) continue;
    const prev = base.slice(0, base.indexOf(c)).reverse().find((p) => out.includes(p));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, c);
  }
  return out.filter((c) => !layout.hidden.includes(c));
}

/** All cards in the user's order, with whether each is shown (for the settings page). */
export function layoutRows(sport: SportType | null, layout: HomeLayout | null): { card: HomeCard; shown: boolean }[] {
  const all = homeOrder(sport, layout ? { ...layout, hidden: [] } : null);
  return all.map((card) => ({ card, shown: !layout?.hidden.includes(card) }));
}
