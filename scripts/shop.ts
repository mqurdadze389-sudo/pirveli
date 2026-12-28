/**
 * Lists shops, or changes one shop's status. Buyers only see approved shops.
 * Usage: npm run shop                     (list)
 *        npm run shop approve <slug>      (also: reject, suspend)
 * The admin panel (/admin/shops) does the same; this works without signing in.
 */
import { config } from "dotenv";
import mongoose from "mongoose";
import { Shop } from "../src/models/Shop";

config({ path: ".env.local" });

const STATUS = { approve: "approved", reject: "rejected", suspend: "suspended" } as const;

async function main() {
  const [command, slug] = process.argv.slice(2);
  await mongoose.connect(process.env.MONGODB_URI!);
  try {
    if (!command) {
      const shops = await Shop.find().sort({ createdAt: -1 }).lean();
      for (const s of shops) console.log(`${s.status.padEnd(10)} ${s.slug}  (${s.name})`);
      if (!shops.length) console.log("No shops yet.");
      return;
    }
    if (!Object.hasOwn(STATUS, command) || !slug) throw new Error("Usage: npm run shop [approve|reject|suspend] <slug>");
    const status = STATUS[command as keyof typeof STATUS];
    const res = await Shop.updateOne({ slug }, { $set: { status, ...(status === "approved" && { approvedAt: new Date() }) } });
    if (!res.matchedCount) throw new Error(`No shop with slug "${slug}"`);
    console.log(`${slug}: ${status}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
