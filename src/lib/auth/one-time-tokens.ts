import "server-only";
import { getRepo } from "@/lib/repos";
import type { AuthTokenType } from "@/models/AuthToken";
import { randomToken, sha256 } from "./crypto";

/** Create a single-use token (replacing older ones of the same type). Returns the raw token for the email link. */
export async function createOneTimeToken(
  userId: string,
  type: AuthTokenType,
  ttlSeconds: number,
): Promise<string> {
  const raw = randomToken(32);
  const repo = await getRepo();
  await repo.saveOneTimeToken(userId, type, sha256(raw), new Date(Date.now() + ttlSeconds * 1000));
  return raw;
}

/** Atomically consume a token. Returns the user id, or null if invalid/expired/used. */
export async function consumeOneTimeToken(raw: string | undefined | null, type: AuthTokenType) {
  if (!raw || raw.length > 200) return null;
  const repo = await getRepo();
  return repo.consumeOneTimeToken(sha256(raw), type);
}

/** Check a token without consuming it (to show the reset form only for valid links). */
export async function isOneTimeTokenValid(raw: string | undefined | null, type: AuthTokenType) {
  if (!raw || raw.length > 200) return false;
  const repo = await getRepo();
  return repo.oneTimeTokenExists(sha256(raw), type);
}
