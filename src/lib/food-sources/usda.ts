/**
 * USDA FoodData Central (https://fdc.nal.usda.gov)
 *
 * - Public domain data (CC0). Free API key from https://fdc.nal.usda.gov/api-key-signup
 *   (api.data.gov). Default limit: 1,000 requests/hour per key. DEMO_KEY works for testing
 *   but is heavily rate limited.
 * - We query "Foundation" and "SR Legacy" foods: generic foods with detailed
 *   vitamin/mineral data, values per 100 g. Names are English only.
 * - The key is used server-side only (env USDA_API_KEY).
 */
import { NUTRIENTS, NUTRIENT_KEYS, unitFactor, type NutrientMap } from "@/lib/nutrition/nutrients";
import { parseRetryAfter, SourceUnavailableError, type FoodCandidate } from "./types";

const BASE = "https://api.nal.usda.gov/fdc/v1";

/** Nutrient as returned by /foods/search (flat) or /food/{id} (nested). */
export interface UsdaNutrient {
  nutrientNumber?: string;
  unitName?: string;
  value?: number;
  amount?: number;
  nutrient?: { number?: string; unitName?: string };
}

export interface UsdaFood {
  fdcId: number;
  description: string;
  dataType?: string;
  brandOwner?: string;
  brandName?: string;
  gtinUpc?: string;
  foodNutrients?: UsdaNutrient[];
}

export function mapUsdaNutrients(list: UsdaNutrient[] | undefined): NutrientMap {
  const byNumber = new Map<string, { value: number; unit: string }>();
  for (const n of list ?? []) {
    const number = n.nutrientNumber ?? n.nutrient?.number;
    const unit = n.unitName ?? n.nutrient?.unitName;
    const value = n.value ?? n.amount;
    if (!number || !unit || typeof value !== "number" || !Number.isFinite(value) || value < 0) continue;
    if (!byNumber.has(number)) byNumber.set(number, { value, unit });
  }
  const out: NutrientMap = {};
  for (const key of NUTRIENT_KEYS) {
    const def = NUTRIENTS[key];
    for (const number of def.usda ?? []) {
      const hit = byNumber.get(number);
      if (!hit) continue;
      const factor = unitFactor(hit.unit, def.unit);
      if (factor === null) continue;
      out[key] = hit.value * factor;
      break;
    }
  }
  return out;
}

export function mapUsdaFood(f: UsdaFood): FoodCandidate {
  return {
    source: "usda",
    source_id: String(f.fdcId),
    source_url: `https://fdc.nal.usda.gov/food-details/${f.fdcId}/nutrients`,
    name: f.description,
    brand: f.brandName || f.brandOwner || null,
    barcode: null,
    serving_size_g: null,
    image_url: null,
    nutrients: mapUsdaNutrients(f.foodNutrients),
  };
}

const apiKey = () => process.env.USDA_API_KEY || "DEMO_KEY";

async function usdaGet(url: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "X-Api-Key": apiKey(), Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 86_400 },
    });
  } catch (e) {
    throw new SourceUnavailableError("usda", (e as Error).message);
  }
  if (res.ok || res.status === 404) return res;
  // api.data.gov answers 429 when the key's hourly budget is used up (DEMO_KEY: a few dozen per hour, shared per IP).
  const retryAfter = res.status === 429 ? (parseRetryAfter(res.headers.get("retry-after")) ?? 3600) : undefined;
  throw new SourceUnavailableError("usda", `HTTP ${res.status}`, res.status, retryAfter);
}

/** Live search (no cache). Use searchUsdaCached from off-cache-store.ts in the app. */
export async function searchUsda(query: string, pageSize = 10): Promise<FoodCandidate[]> {
  const params = new URLSearchParams({ query, pageSize: String(pageSize) });
  params.append("dataType", "Foundation");
  params.append("dataType", "SR Legacy");
  const res = await usdaGet(`${BASE}/foods/search?${params}`);
  if (res.status === 404) return [];
  const body = (await res.json()) as { foods?: UsdaFood[] };
  return (body.foods ?? []).map(mapUsdaFood);
}

/** One food by its FDC id (a single request instead of a search). Use lookupUsdaFood from off-cache-store.ts in the app. */
export async function fetchUsdaFood(fdcId: string): Promise<FoodCandidate | null> {
  if (!/^[0-9]{1,10}$/.test(fdcId)) return null;
  const res = await usdaGet(`${BASE}/food/${fdcId}`);
  if (res.status === 404) return null;
  const f = (await res.json()) as UsdaFood;
  return f && typeof f.fdcId === "number" ? mapUsdaFood(f) : null;
}
