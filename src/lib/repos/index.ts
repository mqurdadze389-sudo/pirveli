import "server-only";
import { connectDB } from "@/lib/db";
import { mongoRepo } from "./mongo";
import type { Repo } from "./types";

export * from "./types";

/** The data source: MongoDB. Throws if MONGODB_URI is missing or the database is unreachable. */
export async function getRepo(): Promise<Repo> {
  await connectDB();
  return mongoRepo;
}
