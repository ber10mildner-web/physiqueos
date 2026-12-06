import type { NutrientMap } from "@/lib/nutrition/nutrients";

export type FoodSource = "openfoodfacts" | "usda" | "custom" | "recipe";

/**
 * A food as returned by a lookup – not yet stored. Values per 100 g.
 * `id` is set when the food already exists in the user's library.
 */
export interface FoodCandidate {
  id?: string;
  source: FoodSource;
  source_id: string | null;
  source_url: string | null;
  name: string;
  brand: string | null;
  barcode: string | null;
  serving_size_g: number | null;
  image_url: string | null;
  nutrients: NutrientMap;
  is_favorite?: boolean;
}

export class SourceUnavailableError extends Error {
  constructor(
    public readonly source: FoodSource,
    message: string,
    /** HTTP status of the external source, if it answered at all (429 = rate limit). */
    public readonly status?: number,
    /** Seconds the source asked us to wait (Retry-After), if it said so. */
    public readonly retryAfterS?: number,
  ) {
    super(message);
  }

  get rateLimited() {
    return this.status === 429;
  }
}

/** Retry-After header in seconds (number or HTTP date), capped to something sensible. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  const s = Number.isFinite(n) ? n : (Date.parse(value) - now) / 1000;
  if (!Number.isFinite(s) || s < 0) return undefined;
  return Math.min(Math.ceil(s), 3600);
}

export const BARCODE_RE = /^[0-9]{6,14}$/;

/** source_id prefix of Visely's bundled basic foods (stored with source "usda"). See basic.ts. */
export const BASIC_PREFIX = "sr28-";

export function isBasicSourceId(sourceId: string | null | undefined): boolean {
  return Boolean(sourceId?.startsWith(BASIC_PREFIX));
}
