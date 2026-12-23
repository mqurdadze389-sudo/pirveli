/**
 * In-memory limiter: 5 requests in any 60 seconds, then the key is blocked for 15 minutes.
 * shortcut: each server instance counts on its own and forgets on restart; move to the
 * MongoDB rateLimit() if the limit must hold across all Vercel instances.
 */
const MAX_REQUESTS = 5;
const WINDOW_MS = 60_000;
const BLOCK_MS = 15 * 60_000;
const SWEEP_AT = 10_000;

type Entry = { hits: number[]; blockedUntil: number };

// On globalThis so separate bundles and dev hot reloads share one map.
const store = globalThis as typeof globalThis & { __burstLimit?: Map<string, Entry> };
const entries = (store.__burstLimit ??= new Map<string, Entry>());

/** Records a request. Returns 0 if it is allowed, otherwise how many minutes the block still lasts. */
export function burstBlockMinutes(key: string, now = Date.now()): number {
  if (entries.size >= SWEEP_AT) {
    for (const [k, e] of entries) {
      if (e.blockedUntil <= now && (e.hits.at(-1) ?? 0) <= now - WINDOW_MS) entries.delete(k);
    }
  }

  const entry = entries.get(key) ?? { hits: [], blockedUntil: 0 };
  entries.set(key, entry);

  if (entry.blockedUntil <= now) {
    entry.hits = entry.hits.filter((t) => t > now - WINDOW_MS);
    if (entry.hits.length < MAX_REQUESTS) {
      entry.hits.push(now);
      return 0;
    }
    entry.hits = [];
    entry.blockedUntil = now + BLOCK_MS;
  }
  return Math.ceil((entry.blockedUntil - now) / 60_000);
}
