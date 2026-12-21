import "server-only";
import { connectDB, isDbConfigured } from "@/lib/db";
import { memoryRepo } from "./memory";
import { mongoRepo } from "./mongo";
import type { Repo } from "./types";

export * from "./types";

let warned = false;

/**
 * The data source for this request: MongoDB when MONGODB_URI is set,
 * otherwise the in-memory mock store seeded from src/data/data.json.
 * Throws if MongoDB is configured but unreachable.
 */
export async function getRepo(): Promise<Repo> {
  if (isDbConfigured()) {
    await connectDB();
    return mongoRepo;
  }
  if (!warned) {
    warned = true;
    console.warn("[data] MONGODB_URI is not set: using mock data from src/data/data.json (in memory).");
  }
  return memoryRepo;
}
