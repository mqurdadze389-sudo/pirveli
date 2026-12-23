import Link from "next/link";
import { formatPrice } from "@/lib/money";
import { t } from "@/i18n/ka";
import type { WishlistItem } from "@/lib/wishlist";
import { Card, CardContent } from "@/components/ui/card";
import { WishlistButton } from "@/components/wishlist/wishlist-button";

/** Product tile: image, then maker, title and price. */
export function ProductCard({ product }: { product: WishlistItem & { hasVariants?: boolean } }) {
  const { id, slug, title, price, image, shopName, hasVariants } = product;
  return (
    <Card size="sm" className="group relative gap-0 py-0 transition-shadow hover:ring-olive has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring">
      <Link href={`/p/${slug}`} className="block h-full outline-none">
        <div className="aspect-square overflow-hidden bg-sand-deep">
          {image && (
            // Plain <img> until Cloudinary + next/image loader lands in Phase 4.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-104 motion-reduce:transition-none"
            />
          )}
        </div>
        <CardContent className="py-4 max-sm:px-4 sm:py-5">
          {shopName && <p className="truncate text-xs text-olive sm:text-sm">{shopName}</p>}
          <p className="mt-1 line-clamp-2 text-sm font-medium break-words underline-offset-4 group-hover:underline sm:text-base">{title}</p>
          <p className="mt-2 text-lg font-semibold tabular-nums sm:text-xl">
            {formatPrice(price)}
            {hasVariants && <span className="text-sm font-normal text-muted-foreground">{t.common.from}</span>}
          </p>
        </CardContent>
      </Link>
      <WishlistButton
        product={{ id, slug, title, price, image, shopName }}
        className="absolute top-3 right-3"
      />
    </Card>
  );
}
