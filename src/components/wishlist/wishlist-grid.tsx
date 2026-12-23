"use client";

import Link from "next/link";
import { HeartIcon } from "lucide-react";

import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { PRODUCT_GRID } from "@/components/catalog/product-grid";
import { ProductCard } from "@/components/product/product-card";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { t } from "@/i18n/ka";
import { useWishlist } from "@/lib/wishlist";

export function WishlistGrid() {
  const { items, ready } = useWishlist();

  if (!ready) return <GridSkeleton count={4} />;

  if (items.length === 0) {
    return (
      <Card className="py-0">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HeartIcon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>{t.wishlist.empty}</EmptyTitle>
            <EmptyDescription>{t.wishlist.emptyHint}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/search" className={buttonVariants({ size: "lg" })}>
              {t.wishlist.browse}
            </Link>
          </EmptyContent>
        </Empty>
      </Card>
    );
  }

  return (
    <>
      <p className="mb-6 text-muted-foreground">
        {t.wishlist.count(items.length)} · {t.wishlist.deviceNote}
      </p>
      <ul className={PRODUCT_GRID}>
        {items.map((item) => (
          <li key={item.id} className="grid">
            <ProductCard product={item} />
          </li>
        ))}
      </ul>
    </>
  );
}
