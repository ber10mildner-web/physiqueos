import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { authorizeUrl, isStravaConfigured } from "@/lib/strava/client";

/** Starts the Strava sign-in: random state in an httpOnly cookie, then off to Strava. */
export async function GET(req: NextRequest) {
  await requireUser();
  const back = new URL("/settings/strava", req.nextUrl.origin);
  if (!isStravaConfigured()) {
    back.searchParams.set("fehler", "server");
    return NextResponse.redirect(back);
  }
  const state = randomBytes(16).toString("base64url");
  const res = NextResponse.redirect(authorizeUrl(new URL("/api/strava/callback", req.nextUrl.origin).toString(), state));
  res.cookies.set("strava_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/strava", maxAge: 600 });
  return res;
}
