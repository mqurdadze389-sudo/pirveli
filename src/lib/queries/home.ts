import { cache } from "react";
import { getRepo, type HomeCategory, type HomeProduct } from "@/lib/repos";

export type { HomeCategory, HomeProduct };

export type HomeCategoryTile = HomeCategory & { image: string | null };

export type HomeMaker = { shopName: string; count: number; items: HomeProduct[] };

export type HomeData = {
  categories: HomeCategoryTile[];
  products: HomeProduct[];
  makers: HomeMaker[];
  mode: "mongo" | "mock" | "error";
};

/** Top-level categories (each with a cover photo from its newest item) + newest products. Deduped per request. */
export const getHomeData = cache(async (): Promise<HomeData> => {
  try {
    const repo = await getRepo();
    const [categories, products, recent] = await Promise.all([
      repo.listCategories(),
      repo.listProducts({ limit: 8 }),
      repo.listProducts({ limit: 60 }),
    ]);
    // shortcut: one small query per category for its cover photo; fine for ~10 categories, store a cover image on Category if that grows.
    const covers = await Promise.all(
      categories.map((c) => repo.listProducts({ categoryId: c.id, limit: 1 })),
    );
    return {
      categories: categories.map((c, i) => ({ ...c, image: covers[i][0]?.image ?? null })),
      products,
      makers: groupByMaker(recent),
      mode: repo.mode,
    };
  } catch (err) {
    console.error("[home] failed to load data:", err);
    return { mode: "error", categories: [], products: [], makers: [] };
  }
});

/** Makers with the most recent pieces first; up to 3 photos each. */
function groupByMaker(products: HomeProduct[]): HomeMaker[] {
  const byShop = new Map<string, HomeProduct[]>();
  for (const p of products) {
    if (!p.shopName) continue;
    byShop.set(p.shopName, [...(byShop.get(p.shopName) ?? []), p]);
  }
  return [...byShop]
    .map(([shopName, items]) => ({ shopName, count: items.length, items: items.filter((i) => i.image).slice(0, 3) }))
    .filter((m) => m.items.length > 0)
    .sort((a, b) => b.count - a.count);
}
