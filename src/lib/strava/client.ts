import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decrypt, encrypt } from "@/lib/garmin/crypto";
import type { StravaSummary } from "./activity";

const OAUTH = "https://www.strava.com/oauth";
const API = "https://www.strava.com/api/v3";
/** Read all of the athlete's own activities (also "only you" ones; shown only to that athlete). */
export const STRAVA_SCOPE = "read,activity:read_all";

export interface StravaTokens {
  access_token: string;
  refresh_token: string;
  /** Unix seconds. */
  expires_at: number;
}

export class StravaError extends Error {
  constructor(
    message: string,
    readonly auth = false,
  ) {
    super(message);
  }
}

export const isStravaConfigured = () => Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET && process.env.SUPABASE_SECRET_KEY);

export function authorizeUrl(redirectUri: string, state: string) {
  const q = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    approval_prompt: "auto",
    scope: STRAVA_SCOPE,
    state,
  });
  // The mobile endpoint opens the Strava app when installed, otherwise the website.
  return `${OAUTH}/mobile/authorize?${q}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch(`${OAUTH}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: process.env.STRAVA_CLIENT_ID, client_secret: process.env.STRAVA_CLIENT_SECRET, ...body }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !json || typeof json.access_token !== "string") throw new StravaError(`Strava ${res.status}`, res.status === 400 || res.status === 401);
  return json;
}

const toTokens = (j: Record<string, unknown>): StravaTokens => ({ access_token: String(j.access_token), refresh_token: String(j.refresh_token), expires_at: Number(j.expires_at) });

export async function exchangeCode(code: string) {
  const j = await tokenRequest({ code, grant_type: "authorization_code" });
  const athlete = (j.athlete ?? {}) as { id?: number; firstname?: string; lastname?: string };
  if (typeof athlete.id !== "number") throw new StravaError("Strava: no athlete");
  const name = [athlete.firstname, athlete.lastname].filter(Boolean).join(" ").trim() || null;
  return { tokens: toTokens(j), athleteId: athlete.id, athleteName: name };
}

/**
 * A valid access token for the user (refreshed and re-saved when it expires within
 * the next hour, as Strava rotates refresh tokens). Uses the admin client; every
 * query is scoped to `userId`.
 */
export async function accessToken(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data: row } = await admin.from("strava_connections").select("enc_tokens").eq("user_id", userId).maybeSingle();
  if (!row) return null;
  let tokens: StravaTokens;
  try {
    tokens = JSON.parse(decrypt(row.enc_tokens, "strava")) as StravaTokens;
  } catch {
    throw new StravaError("bad token", true);
  }
  if (tokens.expires_at - 3600 > Date.now() / 1000) return tokens.access_token;
  try {
    tokens = toTokens(await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refresh_token }));
  } catch (e) {
    if (e instanceof StravaError && e.auth) await markError(admin, userId, "Zugriff abgelaufen oder entzogen. Bitte neu verbinden.");
    throw e;
  }
  await admin
    .from("strava_connections")
    .update({ enc_tokens: encrypt(JSON.stringify(tokens), "strava"), status: "ok", last_error: null, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  return tokens.access_token;
}

export async function markError(admin: SupabaseClient, userId: string, msg: string) {
  await admin
    .from("strava_connections")
    .update({ status: "error", last_error: msg.slice(0, 300), updated_at: new Date().toISOString() })
    .eq("user_id", userId);
}

/** The athlete's activities that started between two Unix times (one request, live, nothing stored). */
export async function listActivities(token: string, after: number, before: number): Promise<StravaSummary[]> {
  const q = new URLSearchParams({ after: String(after), before: String(before), per_page: "30" });
  const res = await fetch(`${API}/athlete/activities?${q}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401) throw new StravaError("Strava 401", true);
  if (!res.ok) throw new StravaError(res.status === 429 ? "rate_limit" : `Strava ${res.status}`);
  const json = await res.json();
  return Array.isArray(json) ? (json as StravaSummary[]) : [];
}

/** Revokes Visely's access at Strava (best effort; the connection row is deleted either way). */
export async function deauthorize(token: string) {
  await fetch(`${OAUTH}/deauthorize`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => undefined);
}
