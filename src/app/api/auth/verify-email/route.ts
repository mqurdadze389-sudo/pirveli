import { NextResponse, type NextRequest } from "next/server";
import { connectDB, isDbConfigured } from "@/lib/db";
import { consumeOneTimeToken } from "@/lib/auth/one-time-tokens";
import { getSessionClaims, refreshAccessClaims } from "@/lib/auth/session";
import { User } from "@/models/User";

/** GET /api/auth/verify-email?token=… — the link from the verification email. */
export async function GET(request: NextRequest) {
  const fail = NextResponse.redirect(new URL("/verify-email?status=invalid", request.url));
  if (!isDbConfigured()) return fail;

  await connectDB();
  const userId = await consumeOneTimeToken(request.nextUrl.searchParams.get("token"), "verify_email");
  if (!userId) return fail;

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { emailVerified: true } },
    { returnDocument: "after", lean: true },
  );
  if (!user) return fail;

  // If this browser is signed in as that user, update the token so the UI reflects it immediately.
  const claims = await getSessionClaims();
  if (claims?.sub === userId) await refreshAccessClaims(user);

  return NextResponse.redirect(new URL("/verify-email?status=ok", request.url));
}
