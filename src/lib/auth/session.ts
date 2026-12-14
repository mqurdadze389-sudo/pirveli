import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { User, type UserRole } from "@/models/User";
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

type SessionUser = {
  _id: Types.ObjectId | string;
  role: UserRole;
  name: string;
  emailVerified: boolean;
};

const MAX_SESSIONS_PER_USER = 10;

function accessClaimsFor(user: SessionUser): AccessClaims {
  return { sub: String(user._id), role: user.role, name: user.name, ev: user.emailVerified };
}

/** Issue a fresh token pair (and persist the refresh id). Returns the tokens so callers outside a request scope (proxy) can set them. */
export async function issueTokens(user: SessionUser) {
  const jti = randomToken(24);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);

  // Store the new refresh id, drop expired ones, keep at most N devices.
  await User.updateOne(
    { _id: user._id },
    { $pull: { refreshTokens: { expiresAt: { $lte: new Date() } } } },
  );
  await User.updateOne(
    { _id: user._id },
    {
      $push: {
        refreshTokens: { $each: [{ hash: sha256(jti), expiresAt }], $slice: -MAX_SESSIONS_PER_USER },
      },
    },
  );

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(accessClaimsFor(user)),
    signRefreshToken({ sub: String(user._id), jti }),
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

  await connectDB();
  const hash = sha256(claims.jti);

  // Atomically consume this refresh id.
  const user = await User.findOneAndUpdate(
    { _id: claims.sub, "refreshTokens.hash": hash, status: "active" },
    { $pull: { refreshTokens: { hash } } },
    { returnDocument: "after", lean: true },
  );

  if (!user) return null;
  return issueTokens(user);
}

/** Sign out this device. */
export async function destroySession() {
  const jar = await cookies();
  const claims = await verifyRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  if (claims) {
    await connectDB();
    await User.updateOne({ _id: claims.sub }, { $pull: { refreshTokens: { hash: sha256(claims.jti) } } });
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/** Sign out every device (after a password reset, for example). */
export async function revokeAllSessions(userId: string | Types.ObjectId) {
  await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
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
 * Authoritative: verifies the token AND loads the user from the DB
 * (so bans and role changes take effect immediately). Deduplicated per request.
 */
export const getCurrentUser = cache(async () => {
  const claims = await getSessionClaims();
  if (!claims) return null;
  await connectDB();
  const user = await User.findById(claims.sub).select("email name role emailVerified status phone createdAt").lean();
  if (!user || user.status !== "active") return null;
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    emailVerified: user.emailVerified,
    phone: user.phone ?? null,
  };
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** For pages/actions: returns the user or redirects to /login. */
export async function requireUser(nextPath = "/account"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For pages/actions: returns the user if they have one of the roles, otherwise redirects. */
export async function requireRole(roles: UserRole[], nextPath = "/"): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (!roles.includes(user.role)) redirect("/");
  return user;
}
