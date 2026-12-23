import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/auth/config";
import { randomToken } from "@/lib/auth/crypto";
import {
  GOOGLE_COOKIE,
  GOOGLE_COOKIE_PATH,
  GOOGLE_COOKIE_TTL_SECONDS,
  googleCredentials,
  googleRedirectUri,
  type GoogleFlow,
} from "@/lib/auth/google";

/** GET /api/auth/google?next=/path — sends the browser to Google's sign-in page. */
export async function GET(request: NextRequest) {
  const credentials = googleCredentials();
  if (!credentials) return NextResponse.redirect(new URL("/login?error=google", request.url));

  const flow: GoogleFlow = {
    state: randomToken(),
    verifier: randomToken(),
    next: request.nextUrl.searchParams.get("next"),
  };
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: credentials.clientId,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: flow.state,
    code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(GOOGLE_COOKIE, JSON.stringify(flow), {
    ...cookieOptions(GOOGLE_COOKIE_TTL_SECONDS),
    path: GOOGLE_COOKIE_PATH,
  });
  return response;
}
