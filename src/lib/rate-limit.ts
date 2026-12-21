import "server-only";
import { headers } from "next/headers";
import { getRepo } from "@/lib/repos";

/** Fixed-window rate limit (MongoDB or in-memory). Returns true if the action is allowed. */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const repo = await getRepo();
  return (await repo.hitRateLimit(key, windowSeconds)) <= limit;
}

/** Best-effort client IP (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
