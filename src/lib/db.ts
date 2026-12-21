import mongoose from "mongoose";
import { env } from "@/lib/env";

/**
 * Cached Mongoose connection.
 * On Vercel each serverless instance reuses the connection across invocations;
 * in dev, the global cache survives hot reloads so we don't open a new pool per edit.
 */
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as { _mongoose?: MongooseCache };
const cached: MongooseCache = (globalForMongoose._mongoose ??= { conn: null, promise: null });

/** True when a MongoDB connection string is set (lets pages degrade gracefully in fresh setups). */
export function isDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = env().MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
