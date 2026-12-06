/**
 * Cache for USDA FoodData Central, in the same table as the Open Food Facts
 * cache (off_cache, public data only, keys "u:…" so they never mix with OFF's "p:…"/"s:…").
 *
 * Why: without an own USDA_API_KEY the app uses DEMO_KEY, which allows only a
 * few dozen requests per hour (per IP, and Vercel's IPs are shared). Every
 * search_foods call used to ask USDA, and create_recipe asked again for each
 * USDA ingredient, so one recipe could use up the hour and fail with HTTP 429.
 * Now a food seen in a search is stored and create_recipe/log_food read it
 * from here without asking USDA again. USDA's Foundation/SR Legacy data barely
 * changes, so cached foods stay valid for long.
 */
import type { OffCacheStore } from "./off-cache";
import { normalizeQuery } from "./off-cache";
import { SourceUnavailableError, type FoodCandidate } from "./types";

const DAY = 86_400_000;
export const USDA_FOOD_FRESH_MS = 180 * DAY;
export const USDA_SEARCH_FRESH_MS = 7 * DAY;

export const usdaFoodKey = (fdcId: string) => `u:${fdcId}`;
export const usdaSearchKey = (q: string, pageSize: number) => `us:${pageSize}:${normalizeQuery(q)}`;

export interface UsdaFetchers {
  food(fdcId: string): Promise<FoodCandidate | null>;
  search(query: string, pageSize: number): Promise<FoodCandidate[]>;
}

type Store = Pick<OffCacheStore, "get" | "put">;

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (e) {
    console.error("usda cache", e);
    return fallback;
  }
}

const foodRow = (f: FoodCandidate) => ({ key: usdaFoodKey(f.source_id ?? ""), kind: "product" as const, name: f.name.slice(0, 300), data: f });

export function createUsdaCache(store: Store | null, fetchers: UsdaFetchers, now: () => number = Date.now) {
  const fresh = (fetchedAt: string, maxAge: number) => now() - Date.parse(fetchedAt) < maxAge;

  async function lookupFood(fdcId: string): Promise<FoodCandidate | null> {
    const cached = store ? await safe(store.get(usdaFoodKey(fdcId)), null) : null;
    if (cached && fresh(cached.fetched_at, USDA_FOOD_FRESH_MS)) return cached.data as FoodCandidate;
    try {
      const food = await fetchers.food(fdcId);
      if (food && store) await safe(store.put([foodRow(food)]), undefined);
      return food;
    } catch (e) {
      if (e instanceof SourceUnavailableError && cached) return cached.data as FoodCandidate;
      throw e;
    }
  }

  async function search(query: string, pageSize: number): Promise<FoodCandidate[]> {
    const key = usdaSearchKey(query, pageSize);
    const cached = store ? await safe(store.get(key), null) : null;
    if (cached && fresh(cached.fetched_at, USDA_SEARCH_FRESH_MS)) return cached.data as FoodCandidate[];
    try {
      const list = await fetchers.search(query, pageSize);
      if (store) {
        const foods = list.filter((f) => f.source_id).map(foodRow);
        await safe(store.put([{ key, kind: "search", name: normalizeQuery(query).slice(0, 300), data: list }, ...foods]), undefined);
      }
      return list;
    } catch (e) {
      if (e instanceof SourceUnavailableError && cached) return cached.data as FoodCandidate[];
      throw e;
    }
  }

  return { lookupFood, search };
}
