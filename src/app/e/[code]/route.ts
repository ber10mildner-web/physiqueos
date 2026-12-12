import { NextResponse, type NextRequest } from "next/server";
import { invitePath } from "@/lib/referral";

/** Invite link visely.de/e/<code>: on to the sign-up, where the code is saved with the new account. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return NextResponse.redirect(new URL(invitePath(code), request.nextUrl.origin));
}
