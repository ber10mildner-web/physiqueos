import type { SourceUnavailableError } from "@/lib/food-sources/types";

const SOURCE_NAMES: Record<string, string> = { openfoodfacts: "Open Food Facts", usda: "USDA FoodData Central" };

/**
 * Error text for Claude when an external food database (not Visely) refuses or fails.
 * Says that nothing was saved, how long to wait, and how to go on without waiting.
 */
export function sourceErrorMessage(e: SourceUnavailableError, what?: string): string {
  const name = SOURCE_NAMES[e.source] ?? e.source;
  const subject = what ? ` while looking up ${what}` : "";
  if (e.rateLimited) {
    const wait = e.retryAfterS ?? 60;
    const waitText = wait >= 120 ? `about ${Math.ceil(wait / 60)} minutes` : `about ${wait} seconds`;
    return [
      `Rate limit of the external food database ${name}${subject} (HTTP 429). This is not a Visely limit and nothing was saved.`,
      `retry_after_seconds: ${wait} (${waitText}). Don't retry right away: retrying before then fails the same way.`,
      `To go on now: use a match from "mine" or "basic" (no external request), or pass this ingredient as "manual" with exactly the per-100 g values search_foods already returned for it (with its name). Never make up values.`,
    ].join("\n");
  }
  return `${name} is not reachable right now${subject} (${e.message}). Nothing was saved. Try again in a moment, or use a match from "mine"/"basic" or the per-100 g values search_foods already returned as "manual".`;
}
