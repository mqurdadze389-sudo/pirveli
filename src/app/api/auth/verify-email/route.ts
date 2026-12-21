import { NextResponse, type NextRequest } from "next/server";
import { getRepo } from "@/lib/repos";
import { consumeOneTimeToken } from "@/lib/auth/one-time-tokens";
import { getSessionClaims, refreshAccessClaims } from "@/lib/auth/session";

/** GET /api/auth/verify-email?token=… — the link from the verification email. */
export async function GET(request: NextRequest) {
  const fail = NextResponse.redirect(new URL("/verify-email?status=invalid", request.url));

  try {
    const userId = await consumeOneTimeToken(request.nextUrl.searchParams.get("token"), "verify_email");
    if (!userId) return fail;

    const repo = await getRepo();
    const user = await repo.updateUser(userId, { emailVerified: true });
    if (!user) return fail;

    // If this browser is signed in as that user, update the token so the UI reflects it immediately.
    const claims = await getSessionClaims();
    if (claims?.sub === userId) await refreshAccessClaims(user);
  } catch (err) {
    console.error("[auth] verify-email failed:", err);
    return fail;
  }

  return NextResponse.redirect(new URL("/verify-email?status=ok", request.url));
}
