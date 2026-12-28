import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  GUEST_ONLY_PATHS,
  PROTECTED_PREFIXES,
  REFRESH_COOKIE,
} from "@/lib/auth/config";
import { verifyAccessToken } from "@/lib/auth/jwt";

/**
 * Optimistic auth checks (no DB): redirects only.
 * Real authorization happens in pages/actions via requireUser()/requireRole().
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const claims = await verifyAccessToken(request.cookies.get(ACCESS_COOKIE)?.value);
  const hasRefresh = request.cookies.has(REFRESH_COOKIE);
  const here = pathname + search;

  // Access token expired but a refresh token exists: renew it on normal page navigations.
  const isPrefetch =
    request.headers.has("next-router-prefetch") || request.headers.get("purpose") === "prefetch";
  if (!claims && hasRefresh && request.method === "GET" && !isPrefetch) {
    const url = new URL("/api/auth/refresh", request.url);
    url.searchParams.set("next", here);
    return NextResponse.redirect(url);
  }

  const rule = PROTECTED_PREFIXES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  // A form posted after the access token expired: the action renews it (getActionUser) and authorizes.
  const renewableAction = !claims && hasRefresh && request.method === "POST";
  if (rule && !renewableAction) {
    if (!claims) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", here);
      return NextResponse.redirect(url);
    }
    if (!(rule.roles as readonly string[]).includes(claims.role)) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  if (claims && GUEST_ONLY_PATHS.includes(pathname)) {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Pages only: skip API routes, Next internals and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)"],
};
