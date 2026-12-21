/**
 * Loads src/data/data.json into MongoDB (upsert by _id, so it's safe to re-run).
 * Usage: npm run seed   (reads MONGODB_URI from .env.local)
 */
import { config } from "dotenv";
import mongoose, { type Model } from "mongoose";
import data from "../src/data/data.json";
import { Category } from "../src/models/Category";
import { Product } from "../src/models/Product";
import { Settings } from "../src/models/Settings";
import { Shop } from "../src/models/Shop";
import { User } from "../src/models/User";

config({ path: ".env.local" });
config();

async function upsertAll(model: Model<never>, docs: { _id: string }[]) {
  await model.init(); // make sure indexes exist
  if (docs.length === 0) return 0;
  const res = await model.bulkWrite(
    docs.map((doc) => ({
      replaceOne: { filter: { _id: doc._id }, replacement: doc as never, upsert: true },
    })),
  );
  return res.upsertedCount + res.modifiedCount;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log(`Connected to ${mongoose.connection.name}`);

  const m = (x: unknown) => x as Model<never>;
  console.log("users      ", await upsertAll(m(User), data.users));
  console.log("categories ", await upsertAll(m(Category), data.categories));
  console.log("shops      ", await upsertAll(m(Shop), data.shops));
  console.log("products   ", await upsertAll(m(Product), data.products));
  await Settings.updateOne(
    { key: "global" },
    { $setOnInsert: { key: "global", commissionRate: 0.1 } },
    { upsert: true },
  );
  console.log("settings    ok (10% commission)");

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
