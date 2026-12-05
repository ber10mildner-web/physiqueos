import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encrypt } from "@/lib/garmin/crypto";
import { exchangeCode, isStravaConfigured } from "@/lib/strava/client";

/** Strava redirects here after the user allowed (or denied) access. */
export async function GET(req: NextRequest) {
  const { userId } = await requireUser();
  const q = req.nextUrl.searchParams;
  const back = new URL("/settings/strava", req.nextUrl.origin);
  const fail = (code: string) => {
    back.searchParams.set("fehler", code);
    const res = NextResponse.redirect(back);
    res.cookies.delete({ name: "strava_state", path: "/api/strava" });
    return res;
  };

  const state = req.cookies.get("strava_state")?.value;
  if (!state || q.get("state") !== state) return fail("state");
  if (q.get("error")) return fail("denied");
  const code = q.get("code");
  if (!code) return fail("denied");
  // The user can untick "view private activities" etc. on Strava's page: without activity access there is nothing to show.
  if (!/activity:read/.test(q.get("scope") ?? "")) return fail("scope");

  const admin = createAdminClient();
  if (!admin || !isStravaConfigured()) return fail("server");
  try {
    const { tokens, athleteId, athleteName } = await exchangeCode(code);
    const { error } = await admin.from("strava_connections").upsert({
      user_id: userId,
      athlete_id: athleteId,
      athlete_name: athleteName,
      enc_tokens: encrypt(JSON.stringify(tokens), "strava"),
      scope: q.get("scope"),
      status: "ok",
      last_error: null,
      updated_at: new Date().toISOString(),
    });
    if (error) return fail("save");
  } catch {
    return fail("exchange");
  }
  back.searchParams.set("verbunden", "1");
  const res = NextResponse.redirect(back);
  res.cookies.delete({ name: "strava_state", path: "/api/strava" });
  return res;
}
