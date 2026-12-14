import "server-only";
import type { Types } from "mongoose";
import { AuthToken, type AuthTokenType } from "@/models/AuthToken";
import { randomToken, sha256 } from "./crypto";

/** Create a single-use token (replacing older ones of the same type). Returns the raw token for the email link. */
export async function createOneTimeToken(
  userId: string | Types.ObjectId,
  type: AuthTokenType,
  ttlSeconds: number,
): Promise<string> {
  const raw = randomToken(32);
  await AuthToken.deleteMany({ user: userId, type });
  await AuthToken.create({
    user: userId,
    type,
    tokenHash: sha256(raw),
    expiresAt: new Date(Date.now() + ttlSeconds * 1000),
  });
  return raw;
}

/** Atomically consume a token. Returns the user id, or null if invalid/expired/used. */
export async function consumeOneTimeToken(raw: string | undefined | null, type: AuthTokenType) {
  if (!raw || raw.length > 200) return null;
  const doc = await AuthToken.findOneAndDelete({
    tokenHash: sha256(raw),
    type,
    expiresAt: { $gt: new Date() },
  }).lean();
  return doc ? String(doc.user) : null;
}

/** Check a token without consuming it (to show the reset form only for valid links). */
export async function isOneTimeTokenValid(raw: string | undefined | null, type: AuthTokenType) {
  if (!raw || raw.length > 200) return false;
  return Boolean(
    await AuthToken.exists({ tokenHash: sha256(raw), type, expiresAt: { $gt: new Date() } }),
  );
}
