import { connectDB, isDbConfigured } from "@/lib/db";
import { Category, Product } from "@/models";

export type HomeCategory = { id: string; name: string; slug: string };
export type HomeProduct = {
  id: string;
  title: string;
  slug: string;
  price: number;
  image: string | null;
  hasVariants: boolean;
};

export type HomeData = {
  categories: HomeCategory[];
  products: HomeProduct[];
  dbError: boolean;
};

/** Top-level categories + newest active products. Degrades to empty lists if the DB is unreachable. */
export async function getHomeData(): Promise<HomeData> {
  if (!isDbConfigured()) {
    console.warn("[home] MONGODB_URI is not set: showing an empty catalog. Add it to .env.local.");
    return { dbError: true, categories: [], products: [] };
  }
  try {
    await connectDB();
    const [categories, products] = await Promise.all([
      Category.find({ parent: null, isActive: true }).sort({ order: 1 }).limit(12).lean(),
      Product.find({ status: "active" })
        .sort({ createdAt: -1 })
        .limit(12)
        .select("title slug price images variants")
        .lean(),
    ]);

    return {
      dbError: false,
      categories: categories.map((c) => ({ id: String(c._id), name: c.name, slug: c.slug })),
      products: products.map((p) => ({
        id: String(p._id),
        title: p.title,
        slug: p.slug,
        price: p.price,
        image: p.images?.[0]?.url ?? null,
        hasVariants: (p.variants?.length ?? 0) > 0,
      })),
    };
  } catch (err) {
    console.error("[home] failed to load data:", err);
    return { dbError: true, categories: [], products: [] };
  }
}
