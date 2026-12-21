"use client";

import Link from "next/link";
import { HeartIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { t } from "@/i18n/ka";
import { formatPrice } from "@/lib/money";
import { useWishlist } from "@/lib/wishlist";

const grid = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4";

export function WishlistGrid() {
  const { items, ready } = useWishlist();

  if (!ready) {
    return (
      <div className={grid}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-square w-full rounded-2xl bg-sand-deep" />
            <div className="mt-2 space-y-1.5">
              <Skeleton className="h-3 w-1/2 rounded-2xl bg-sand-deep" />
              <Skeleton className="h-4 w-3/4 rounded-2xl bg-sand-deep" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center">
        <HeartIcon className="mx-auto size-10 text-olive" aria-hidden />
        <p className="mt-4 font-medium">{t.wishlist.empty}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.wishlist.emptyHint}</p>
        <Link href="/search" className={buttonVariants({ size: "lg", className: "mt-6 h-11 rounded-full bg-olive px-5 text-sand-light hover:bg-olive-deep" })}>
          {t.wishlist.browse}
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted-foreground">
        {t.wishlist.count(items.length)} · {t.wishlist.deviceNote}
      </p>
      <ul className={grid}>
        {items.map((item) => (
          <li key={item.id} className="relative">
            <Link
              href={`/p/${item.slug}`}
              className="group block rounded-2xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              <div className="aspect-square overflow-hidden rounded-2xl bg-sand-deep">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt="" className="size-full object-cover" />
                )}
              </div>
              <div className="mt-3 px-0.5">
                {item.shopName && (
                  <p className="truncate text-xs font-medium text-olive">
                    {item.shopName}
                  </p>
                )}
                <p className="mt-0.5 line-clamp-2 text-sm underline-offset-4 group-hover:underline">{item.title}</p>
                <p className="mt-1 font-semibold tabular-nums">{formatPrice(item.price)}</p>
              </div>
            </Link>
            <WishlistButton product={item} className="absolute top-2 right-2" />
          </li>
        ))}
      </ul>
    </>
  );
}
