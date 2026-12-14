import "server-only";
import { headers } from "next/headers";
import { RateLimit } from "@/models/RateLimit";

/**
 * Fixed-window rate limit backed by MongoDB.
 * Returns true if the action is allowed. Caller must have connected to the DB.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  // Start a fresh window if the old one expired (TTL cleanup can lag up to a minute).
  await RateLimit.deleteOne({ key, expiresAt: { $lte: now } });
  const doc = await RateLimit.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
    { upsert: true, returnDocument: "after", lean: true },
  );
  return (doc?.count ?? 0) <= limit;
}

/** Best-effort client IP (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
