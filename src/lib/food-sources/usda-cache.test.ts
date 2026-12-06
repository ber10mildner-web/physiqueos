import { describe, expect, it, vi } from "vitest";
import type { CacheRow, OffCacheStore } from "./off-cache";
import { createUsdaCache, USDA_FOOD_FRESH_MS, usdaFoodKey } from "./usda-cache";
import { parseRetryAfter, SourceUnavailableError, type FoodCandidate } from "./types";

const food = (id: string, name: string): FoodCandidate => ({
  source: "usda",
  source_id: id,
  source_url: null,
  name,
  brand: null,
  barcode: null,
  serving_size_g: null,
  image_url: null,
  nutrients: { energy_kcal: 52, protein_g: 0.3, carbs_g: 14, fat_g: 0.2 },
});

function memoryStore(now: () => number): Pick<OffCacheStore, "get" | "put"> & { rows: Map<string, CacheRow> } {
  const rows = new Map<string, CacheRow>();
  return {
    rows,
    get: async (key) => rows.get(key) ?? null,
    put: async (list) => list.forEach((r) => rows.set(r.key, { ...r, fetched_at: new Date(now()).toISOString() })),
  };
}

describe("USDA cache", () => {
  it("serves a food found in a search without asking USDA again (create_recipe after search_foods)", async () => {
    let t = 1_000_000;
    const store = memoryStore(() => t);
    const fetchers = { search: vi.fn(async () => [food("171688", "Apples, raw")]), food: vi.fn(async () => null) };
    const cache = createUsdaCache(store, fetchers, () => t);
    await cache.search("apple", 6);
    t += 60_000;
    expect(await cache.lookupFood("171688")).toMatchObject({ name: "Apples, raw" });
    expect(fetchers.food).not.toHaveBeenCalled();
    // the same search again is answered from the cache too
    await cache.search("Apple ", 6);
    expect(fetchers.search).toHaveBeenCalledTimes(1);
    expect(store.rows.has(usdaFoodKey("171688"))).toBe(true);
  });

  it("asks USDA once by id when the food is not cached and keeps the old copy when USDA is rate limited", async () => {
    let t = 1_000_000;
    const store = memoryStore(() => t);
    const fetchers = { search: vi.fn(), food: vi.fn(async (id: string) => food(id, "Rice")) };
    const cache = createUsdaCache(store, fetchers, () => t);
    expect(await cache.lookupFood("169756")).toMatchObject({ name: "Rice" });
    t += USDA_FOOD_FRESH_MS + 1;
    fetchers.food.mockRejectedValueOnce(new SourceUnavailableError("usda", "HTTP 429", 429, 3600));
    expect(await cache.lookupFood("169756")).toMatchObject({ name: "Rice" });
  });

  it("passes the rate limit on when nothing is cached", async () => {
    const fetchers = { search: vi.fn(), food: vi.fn(async () => Promise.reject(new SourceUnavailableError("usda", "HTTP 429", 429, 3600))) };
    const cache = createUsdaCache(memoryStore(() => 0), fetchers, () => 0);
    await expect(cache.lookupFood("1")).rejects.toMatchObject({ rateLimited: true, retryAfterS: 3600 });
  });
});

describe("parseRetryAfter", () => {
  it("reads seconds and HTTP dates", () => {
    expect(parseRetryAfter("30")).toBe(30);
    expect(parseRetryAfter(new Date(10_000 + 90_000).toUTCString(), 10_000)).toBe(90);
    expect(parseRetryAfter(null)).toBeUndefined();
    expect(parseRetryAfter("soon")).toBeUndefined();
    expect(parseRetryAfter("999999")).toBe(3600);
  });
});
