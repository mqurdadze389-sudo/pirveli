import { ProductCard } from "@/components/product/product-card";
import type { HomeProduct } from "@/lib/repos";

export function ProductGrid({ products }: { products: HomeProduct[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
