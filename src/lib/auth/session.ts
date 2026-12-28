import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getRepo, type UserRecord } from "@/lib/repos";
import type { UserRole } from "@/models/User";
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  cookieOptions,
} from "./config";
import { randomToken, sha256 } from "./crypto";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type AccessClaims,
} from "./jwt";

type SessionUser = Pick<UserRecord, "id" | "role" | "name" | "emailVerified">;

const MAX_SESSIONS_PER_USER = 10;

function accessClaimsFor(user: SessionUser): AccessClaims {
  return { sub: user.id, role: user.role, name: user.name, ev: user.emailVerified };
}

/** Issue a fresh token pair (and persist the refresh id). Returns the tokens so route handlers can set them. */
export async function issueTokens(user: SessionUser) {
  const jti = randomToken(24);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);
  const repo = await getRepo();
  await repo.addRefreshToken(user.id, sha256(jti), expiresAt, MAX_SESSIONS_PER_USER);

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(accessClaimsFor(user)),
    signRefreshToken({ sub: user.id, jti }),
  ]);
  return { accessToken, refreshToken };
}

async function setTokenCookies(tokens: { accessToken: string; refreshToken: string }) {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions(ACCESS_TTL_SECONDS));
  jar.set(REFRESH_COOKIE, tokens.refreshToken, cookieOptions(REFRESH_TTL_SECONDS));
}

/** Sign the user in: call from a Server Action or Route Handler. */
export async function createSession(user: SessionUser) {
  await setTokenCookies(await issueTokens(user));
}

/**
 * Exchange a refresh token for a new pair (rotation): each refresh token works once.
 * An already-used or revoked token simply fails. (We don't revoke all sessions on reuse,
 * because two tabs refreshing at the same moment would log the user out everywhere.)
 */
export async function rotateRefreshToken(refreshToken: string | undefined) {
  const claims = await verifyRefreshToken(refreshToken);
  if (!claims) return null;
  const repo = await getRepo();
  const user = await repo.consumeRefreshToken(claims.sub, sha256(claims.jti));
  if (!user) return null;
  return issueTokens(user);
}

/** Sign out this device. */
export async function destroySession() {
  const jar = await cookies();
  const claims = await verifyRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  if (claims) {
    try {
      const repo = await getRepo();
      await repo.removeRefreshToken(claims.sub, sha256(claims.jti));
    } catch (err) {
      console.error("[auth] could not revoke refresh token:", err);
    }
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/** Sign out every device (after a password reset, for example). */
export async function revokeAllSessions(userId: string) {
  const repo = await getRepo();
  await repo.clearRefreshTokens(userId);
}

/** Re-issue the access token after the user's role/name/verification changed. */
export async function refreshAccessClaims(user: SessionUser) {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, await signAccessToken(accessClaimsFor(user)), cookieOptions(ACCESS_TTL_SECONDS));
}

/**
 * Fast, optimistic: the claims inside the access token, with no DB lookup.
 * Good for UI (header). Don't use it to authorize data access.
 */
export const getSessionClaims = cache(async (): Promise<AccessClaims | null> => {
  const jar = await cookies();
  return verifyAccessToken(jar.get(ACCESS_COOKIE)?.value);
});

/**
 * Authoritative: verifies the token AND loads the user from the data store
 * (so bans and role changes take effect immediately). Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<UserRecord | null> => {
  const claims = await getSessionClaims();
  if (!claims) return null;
  const repo = await getRepo();
  const user = await repo.findUserById(claims.sub);
  if (!user || user.status !== "active") return null;
  return user;
});

/**
 * For Server Actions: getCurrentUser, but an expired access token is renewed first. The proxy only
 * renews on page loads, so a long-open form would otherwise be refused after 15 minutes.
 */
export async function getActionUser(): Promise<UserRecord | null> {
  const user = await getCurrentUser();
  if (user) return user;
  const jar = await cookies();
  const tokens = await rotateRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  if (!tokens) return null;
  await setTokenCookies(tokens);
  const claims = await verifyAccessToken(tokens.accessToken);
  return claims ? (await getRepo()).findUserById(claims.sub) : null;
}

export type CurrentUser = UserRecord;

/** For pages/actions: returns the user or redirects to /login. */
export async function requireUser(nextPath = "/account"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    // A valid token whose user is banned or deleted: the refresh route clears it. Sent straight to
    // /login, the proxy would still see a signed-in user and bounce them back here forever.
    const path = (await getSessionClaims()) ? "/api/auth/refresh" : "/login";
    redirect(`${path}?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

/** For pages/actions: returns the user if they have one of the roles, otherwise redirects. */
export async function requireRole(roles: UserRole[], nextPath = "/"): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (!roles.includes(user.role)) redirect("/");
  return user;
}
