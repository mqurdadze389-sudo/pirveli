/**
 * Auth constants. Kept free of Node-only imports because proxy.ts uses them too.
 */
export const ACCESS_COOKIE = "at";
export const REFRESH_COOKIE = "rt";

export const ACCESS_TTL_SECONDS = 60 * 15; // 15 minutes
export const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export const EMAIL_VERIFY_TTL_SECONDS = 60 * 60 * 24; // 24 hours
export const PASSWORD_RESET_TTL_SECONDS = 60 * 60; // 1 hour

/** Paths that require a signed-in user, and the role each one needs. Checked optimistically in proxy.ts. */
export const PROTECTED_PREFIXES = [
  { prefix: "/account", roles: ["buyer", "seller", "admin"] },
  { prefix: "/seller", roles: ["seller", "admin"] },
  { prefix: "/admin", roles: ["admin"] },
] as const;

/** Pages a signed-in user shouldn't see (they get sent to /account). */
export const GUEST_ONLY_PATHS = ["/login", "/register"];

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** Only allow same-site relative redirects (prevents open redirects via ?next=). */
export function safeNext(next: string | null | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
