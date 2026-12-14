import Link from "next/link";
import { formatPrice } from "@/lib/money";
import { t } from "@/i18n/ka";
import type { HomeProduct } from "@/lib/queries/home";

export function ProductCard({ product }: { product: HomeProduct }) {
  return (
    <Link href={`/p/${product.slug}`} className="group block">
      <div className="aspect-square overflow-hidden rounded-lg bg-muted">
        {product.image && (
          // Plain <img> until Cloudinary + next/image loader lands in Phase 4.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm">{product.title}</p>
      <p className="mt-1 font-medium">
        {formatPrice(product.price)}
        {product.hasVariants && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">{t.common.from}</span>
        )}
      </p>
    </Link>
  );
}
