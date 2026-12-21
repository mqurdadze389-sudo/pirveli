"use client";

import Link from "next/link";
import { HeartIcon } from "lucide-react";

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
      className={buttonVariants({ variant: "ghost", size: "icon-lg", className: "relative size-11 rounded-full text-foreground hover:bg-sand-deep lg:size-9" })}
    >
      <HeartIcon className="size-5" aria-hidden />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-olive px-1 text-[11px] font-bold text-sand-light tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
