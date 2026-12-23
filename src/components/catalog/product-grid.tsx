import { ProductCard } from "@/components/product/product-card";
import type { HomeProduct } from "@/lib/repos";

/** Columns shared by every product grid and its skeletons. */
export const PRODUCT_GRID = "grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4";

export function ProductGrid({ products }: { products: HomeProduct[] }) {
  return (
    <div className={PRODUCT_GRID}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
