import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** URL-safe random token, e.g. for email links and refresh-token ids. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** One-way hash for storing tokens in the DB (a DB leak doesn't leak usable tokens). */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

let dummyHash: Promise<string> | null = null;

/**
 * Compare against a throwaway hash when the email doesn't exist,
 * so login takes the same time either way (no user enumeration by timing).
 */
export async function burnPasswordCheck(password: string): Promise<false> {
  dummyHash ??= bcrypt.hash(randomToken(16), BCRYPT_ROUNDS);
  await bcrypt.compare(password, await dummyHash);
  return false;
}
