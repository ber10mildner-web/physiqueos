/**
 * Where a visitor came from, without cookies or anything stored on the device.
 *
 * Links in social posts carry `?utm_source=pinterest&utm_campaign=pin-03`. On the
 * first request the proxy turns that (or the referring website) into our own short
 * `?src=…&cmp=…` parameters, counts one anonymous visit and keeps the parameters in
 * the address up to the sign-up and waitlist forms, which save them.
 */

export const SRC_PARAM = "src";
export const CMP_PARAM = "cmp";

export type Attribution = { source: string; campaign?: string };

/** Pages someone can land on from outside. Other paths (API, auth callback, ...) are never counted. */
export const LANDINGS: Record<string, "app" | "login" | "warteliste"> = { "/": "app", "/login": "login", "/warteliste": "warteliste" };

const UTM_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"];

export function cleanSource(v: string | null | undefined) {
  const s = v?.trim().toLowerCase();
  return s && /^[a-z0-9_-]{1,40}$/.test(s) ? s : undefined;
}

export function cleanCampaign(v: string | null | undefined) {
  const s = v?.trim().toLowerCase();
  return s && /^[a-z0-9_-]{1,60}$/.test(s) ? s : undefined;
}

/** Reads `src`/`cmp` (or a raw `utm_source`/`ref` link) from page search params. */
export function attributionFromParams(params: Record<string, string | string[] | undefined>): Attribution | undefined {
  const one = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const source = cleanSource(one(SRC_PARAM)) ?? cleanSource(one("utm_source")) ?? cleanSource(one("ref"));
  if (!source) return undefined;
  return { source, campaign: cleanCampaign(one(CMP_PARAM)) ?? cleanCampaign(one("utm_campaign")) };
}

const REFERRERS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, "pinterest"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(reddit\.com)$/, "reddit"],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)(bing\.com|duckduckgo\.com|ecosia\.org)$/, "suche"],
];

/** Maps another website's address to a short source name; our own site and unknown values give undefined. */
export function sourceFromReferrer(referrer: string | null, ownHost: string): string | undefined {
  if (!referrer) return undefined;
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return undefined;
  }
  const bare = (h: string) => h.replace(/^www\./, "");
  if (!host || bare(host) === bare(ownHost.toLowerCase().split(":")[0])) return undefined;
  for (const [re, name] of REFERRERS) if (re.test(host)) return name;
  return "andere-seite";
}

// Link-preview crawlers (they fetch every pin/post link) must not count as visits.
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|skype|headless|lighthouse|curl|wget|python|node-fetch|go-http/i;

export function isBot(userAgent: string | null) {
  return !userAgent || BOTS.test(userAgent);
}

/**
 * Decides whether a request is someone arriving from outside. Returns what to count and the
 * clean address to send them on to (utm parameters replaced by src/cmp), or undefined.
 */
export function landingAttribution(url: URL, headers: Headers): { attribution: Attribution; landing: "app" | "login" | "warteliste"; next: URL } | undefined {
  const landing = LANDINGS[url.pathname];
  if (!landing) return undefined;
  // Already handled on an earlier request (our own redirect keeps the Referer, so don't count twice).
  if (url.searchParams.has(SRC_PARAM)) return undefined;
  // Only real page loads, not prefetches or app-internal navigation.
  if (headers.get("rsc") || headers.get("next-router-prefetch") || headers.get("purpose") === "prefetch") return undefined;
  const dest = headers.get("sec-fetch-dest");
  if (dest && dest !== "document") return undefined;
  if (isBot(headers.get("user-agent"))) return undefined;

  const p = url.searchParams;
  const source = cleanSource(p.get("utm_source")) ?? cleanSource(p.get("ref")) ?? sourceFromReferrer(headers.get("referer"), url.host);
  if (!source) return undefined;
  const campaign = cleanCampaign(p.get("utm_campaign"));

  const next = new URL(url);
  for (const k of UTM_PARAMS) next.searchParams.delete(k);
  next.searchParams.set(SRC_PARAM, source);
  if (campaign) next.searchParams.set(CMP_PARAM, campaign);
  return { attribution: { source, campaign }, landing, next };
}

/** Builds a tracked link for a post, e.g. utmLink("pinterest", "pin-03"). */
export function utmLink(source: string, campaign: string, base = "https://visely.de/") {
  const u = new URL(base);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_campaign", campaign);
  return u.toString();
}
