import Link from "next/link";
import { formatPrice } from "@/lib/money";
import { t } from "@/i18n/ka";
import type { HomeProduct } from "@/lib/repos";
import { WishlistButton } from "@/components/wishlist/wishlist-button";

/** Product tile: rounded image, then maker, title and price. */
export function ProductCard({ product }: { product: HomeProduct }) {
  return (
    <div className="group relative">
      <Link
        href={`/p/${product.slug}`}
        className="block rounded-2xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        <div className="aspect-square overflow-hidden rounded-2xl bg-sand-deep">
          {product.image && (
            // Plain <img> until Cloudinary + next/image loader lands in Phase 4.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt={product.title} loading="lazy" className="size-full object-cover" />
          )}
        </div>
        <div className="mt-3 px-0.5">
          {product.shopName && (
            <p className="truncate text-xs font-medium text-olive">
              {product.shopName}
            </p>
          )}
          <p className="mt-0.5 line-clamp-2 text-sm text-foreground underline-offset-4 group-hover:underline">
            {product.title}
          </p>
          <p className="mt-1 font-semibold tabular-nums">
            {formatPrice(product.price)}
            {product.hasVariants && <span className="font-normal text-muted-foreground">{t.common.from}</span>}
          </p>
        </div>
      </Link>
      <WishlistButton
        product={{
          id: product.id,
          slug: product.slug,
          title: product.title,
          price: product.price,
          image: product.image,
          shopName: product.shopName,
        }}
        className="absolute top-2 right-2"
      />
    </div>
  );
}
