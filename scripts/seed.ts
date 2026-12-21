/**
 * Creates the reference data the site needs: product categories and global
 * settings (10% commission). Upserts by slug/key, so it's safe to re-run.
 * Usage: npm run seed   (reads MONGODB_URI from .env.local)
 */
import { config } from "dotenv";
import mongoose from "mongoose";
import { Category } from "../src/models/Category";
import { Settings } from "../src/models/Settings";

config({ path: ".env.local" });
config();

const CATEGORIES = [
  { name: "სამკაულები", slug: "jewelry" },
  { name: "კერამიკა", slug: "ceramics" },
  { name: "თექა", slug: "felt" },
  { name: "ტექსტილი", slug: "textiles" },
  { name: "ხის ნაკეთობები", slug: "wood" },
  { name: "ტყავის ნაწარმი", slug: "leather" },
  { name: "ხელოვნება", slug: "art" },
  { name: "სახლი და დეკორი", slug: "home-decor" },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log(`Connected to database "${mongoose.connection.name}"`);

  await Category.init(); // make sure indexes exist
  await Category.bulkWrite(
    CATEGORIES.map((c, i) => ({
      updateOne: {
        filter: { slug: c.slug },
        update: { $set: { name: c.name, order: i + 1 }, $setOnInsert: { slug: c.slug, parent: null, isActive: true } },
        upsert: true,
      },
    })),
  );
  console.log(`categories  ${CATEGORIES.length} ok`);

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
