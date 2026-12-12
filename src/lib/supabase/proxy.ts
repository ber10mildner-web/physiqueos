import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseEnv } from "./env";
import { CMP_PARAM, landingAttribution, SRC_PARAM } from "@/lib/attribution";

const PUBLIC_PATHS = ["/login", "/auth", "/setup", "/warteliste", "/impressum", "/datenschutz", "/agb", "/widerruf", "/kuendigen", "/newsletter", "/e/", "/manifest.webmanifest", "/icons"];

/** Refreshes the auth session on every request and redirects signed-out users to /login. */
export async function updateSession(request: NextRequest) {
  // Supabase falls back to the Site URL (e.g. "/?code=…") when the redirect URL
  // is not on its allow list. Route such links to the callback handler.
  const { pathname, searchParams } = request.nextUrl;
  if (!pathname.startsWith("/auth/") && (searchParams.has("code") || searchParams.has("token_hash"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  // Someone arriving from a social post or another website: count one anonymous visit and
  // swap the utm parameters for our short src/cmp ones, which the sign-up forms pick up.
  const arrival = request.method === "GET" ? landingAttribution(request.nextUrl, request.headers) : undefined;
  if (arrival && isSupabaseConfigured()) {
    const { url, key } = supabaseEnv();
    const counter = createServerClient(url, key, { cookies: { getAll: () => [], setAll: () => {} } });
    const { error } = await counter.rpc("log_visit", {
      p_source: arrival.attribution.source,
      p_campaign: arrival.attribution.campaign ?? null,
      p_landing: arrival.landing,
    });
    // Before the migration has run the function is missing: never block the visitor for a statistic.
    if (error && error.code !== "PGRST202") console.error("log_visit failed", error.message);
    return NextResponse.redirect(arrival.next);
  }

  const isPublic = PUBLIC_PATHS.some((p) => request.nextUrl.pathname.startsWith(p));
  if (!isSupabaseConfigured()) {
    if (isPublic) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = "/setup";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user && !isPublic && !request.nextUrl.pathname.startsWith("/api")) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    // Keep where a new visitor came from, so the sign-up form can save it.
    for (const k of [SRC_PARAM, CMP_PARAM]) {
      const v = request.nextUrl.searchParams.get(k);
      if (v) loginUrl.searchParams.set(k, v);
    }
    return NextResponse.redirect(loginUrl);
  }
  return response;
}
