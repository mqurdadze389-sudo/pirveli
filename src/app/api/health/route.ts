import mongoose from "mongoose";
import { connection } from "next/server";
import { connectDB, isDbConfigured } from "@/lib/db";

/** GET /api/health — reports whether the app can reach MongoDB. */
export async function GET() {
  await connection(); // always run at request time
  if (!isDbConfigured()) {
    return Response.json({ ok: true, db: "mock", source: "src/data/data.json" });
  }
  try {
    await connectDB();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ ok: true, db: "up" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return Response.json({ ok: false, db: "down", error: message }, { status: 503 });
  }
}
