"use client";

import Link from "next/link";
import { HeartIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n/ka";
import { useWishlist } from "@/lib/wishlist";

export function WishlistLink() {
  const { items, ready } = useWishlist();
  const count = ready ? items.length : 0;

  return (
    <Link
      href="/wishlist"
      aria-label={count > 0 ? `${t.wishlist.title} (${t.wishlist.count(count)})` : t.wishlist.title}
      className={buttonVariants({ variant: "ghost", size: "icon-lg", className: "relative" })}
    >
      <HeartIcon aria-hidden />
      {count > 0 && (
        <Badge aria-hidden className="absolute -top-1 -right-1 h-6 min-w-6 px-1.5 font-bold tabular-nums">
          {count}
        </Badge>
      )}
    </Link>
  );
}
