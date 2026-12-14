import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  cookieOptions,
  safeNext,
} from "@/lib/auth/config";
import { rotateRefreshToken } from "@/lib/auth/session";
import { isDbConfigured } from "@/lib/db";

/**
 * GET /api/auth/refresh?next=/path
 * proxy.ts sends the browser here when the access token has expired but a refresh token exists.
 * Rotates the refresh token, sets fresh cookies, and returns the user to where they were going.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"), "/");
  const response = NextResponse.redirect(new URL(next, request.url));
  response.headers.set("Cache-Control", "no-store");

  let tokens = null;
  if (isDbConfigured()) {
    try {
      tokens = await rotateRefreshToken(request.cookies.get(REFRESH_COOKIE)?.value);
    } catch (err) {
      console.error("[auth] refresh failed:", err);
    }
  }

  if (tokens) {
    response.cookies.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions(ACCESS_TTL_SECONDS));
    response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, cookieOptions(REFRESH_TTL_SECONDS));
  } else {
    // Invalid/expired/reused: clear both so proxy won't loop back here.
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
  }
  return response;
}
