import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "@/lib/env";

/**
 * Google OAuth 2.0 (authorization code flow with state + PKCE).
 * https://developers.google.com/identity/protocols/oauth2/web-server
 */
export const GOOGLE_COOKIE = "g_oauth";
export const GOOGLE_COOKIE_PATH = "/api/auth/google";
export const GOOGLE_COOKIE_TTL_SECONDS = 60 * 10;

export type GoogleFlow = { state: string; verifier: string; next: string | null };
export type GoogleProfile = { googleId: string; email: string; name: string };

const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export function googleCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** Must match an "Authorized redirect URI" in Google Cloud Console exactly. */
export function googleRedirectUri(): string {
  return new URL("/api/auth/google/callback", env().APP_URL).toString();
}

/** Exchange the code for an ID token and return the verified profile. Throws if anything doesn't check out. */
export async function fetchGoogleProfile(code: string, verifier: string): Promise<GoogleProfile> {
  const credentials = googleCredentials();
  if (!credentials) throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: googleRedirectUri(),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Google token exchange failed: ${body.error} ${body.error_description ?? ""}`);

  const { payload } = await jwtVerify<{ email?: string; email_verified?: boolean; name?: string }>(
    body.id_token,
    jwks,
    { issuer: ["https://accounts.google.com", "accounts.google.com"], audience: credentials.clientId },
  );
  // Accounts are linked by email, so an unverified address must never be trusted.
  if (!payload.sub || !payload.email || payload.email_verified !== true) {
    throw new Error("Google account has no verified email");
  }
  const email = payload.email.toLowerCase();
  return { googleId: payload.sub, email, name: (payload.name?.trim() || email.split("@")[0]).slice(0, 80) };
}
