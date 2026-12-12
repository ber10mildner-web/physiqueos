import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TOKEN_RE } from "@/lib/newsletter/mail";

/**
 * One-click unsubscribe (RFC 8058): Gmail, Apple Mail etc. POST here when someone taps
 * "Abbestellen" next to the sender. The token from the List-Unsubscribe header is enough.
 */
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (TOKEN_RE.test(token)) {
    const supabase = await createClient();
    await supabase.rpc("newsletter_unsubscribe", { p_token: token });
  }
  return new NextResponse(null, { status: 204 });
}

/** Opening the header link in a browser leads to the normal unsubscribe page. */
export function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  return NextResponse.redirect(new URL(`/newsletter?abmelden=${encodeURIComponent(token)}`, request.nextUrl.origin));
}
