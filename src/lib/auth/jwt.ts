import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from "./config";
import type { UserRole } from "@/models/User";

/**
 * JWT signing/verification with jose (HS256).
 * Shared by proxy.ts (optimistic checks) and server code. No DB access here.
 */

const ISSUER = "pirveli";

export type AccessClaims = {
  sub: string; // user id
  role: UserRole;
  name: string;
  ev: boolean; // email verified
};

export type RefreshClaims = {
  sub: string;
  jti: string; // stored hashed on the user, so it can be revoked/rotated
};

function secret(name: "JWT_SECRET" | "JWT_REFRESH_SECRET"): Uint8Array {
  const value = process.env[name];
  if (!value || value.length < 32) {
    throw new Error(`${name} is missing or shorter than 32 characters. See .env.example`);
  }
  return new TextEncoder().encode(value);
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  const { sub, ...rest } = claims;
  return new SignJWT(rest)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer(ISSUER)
    .setAudience("access")
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(secret("JWT_SECRET"));
}

export async function signRefreshToken(claims: RefreshClaims): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setJti(claims.jti)
    .setIssuer(ISSUER)
    .setAudience("refresh")
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_SECONDS}s`)
    .sign(secret("JWT_REFRESH_SECRET"));
}

/** Returns the claims, or null if the token is missing, expired, tampered with, or secrets aren't set. */
export async function verifyAccessToken(token: string | undefined): Promise<AccessClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<JWTPayload & Omit<AccessClaims, "sub">>(
      token,
      secret("JWT_SECRET"),
      { issuer: ISSUER, audience: "access", algorithms: ["HS256"] },
    );
    if (!payload.sub || !payload.role) return null;
    return { sub: payload.sub, role: payload.role, name: payload.name, ev: Boolean(payload.ev) };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token: string | undefined): Promise<RefreshClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret("JWT_REFRESH_SECRET"), {
      issuer: ISSUER,
      audience: "refresh",
      algorithms: ["HS256"],
    });
    if (!payload.sub || !payload.jti) return null;
    return { sub: payload.sub, jti: payload.jti };
  } catch {
    return null;
  }
}
