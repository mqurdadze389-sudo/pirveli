"use client";

import type { MouseEvent } from "react";
import { HeartIcon } from "lucide-react";
import { toast } from "sonner";

import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";
import { useWishlist, type WishlistItem } from "@/lib/wishlist";

export function WishlistButton({
  product,
  variant = "icon",
  className,
}: {
  product: WishlistItem;
  variant?: "icon" | "full";
  className?: string;
}) {
  const { has, toggle, ready } = useWishlist();
  const saved = ready && has(product.id);
  const label = saved ? t.wishlist.remove : t.wishlist.add;

  function onClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const now = toggle(product);
    if (now) toast(t.wishlist.added);
    else toast(t.wishlist.removed, { action: { label: "დაბრუნება", onClick: () => toggle(product) } });
  }

  const heart = <HeartIcon className={cn("size-5", saved && "fill-current text-olive")} aria-hidden />;
  const base =
    "inline-flex items-center justify-center rounded-full border border-border bg-card/90 text-foreground transition-colors hover:bg-sand-deep focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none";

  if (variant === "full") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        onClick={onClick}
        className={cn(base, "h-11 w-full gap-2 px-4 text-sm font-medium", className)}
      >
        {heart}
        {label}
      </button>
    );
  }

  return (
    <button type="button" aria-label={label} aria-pressed={saved} onClick={onClick} className={cn(base, "size-11", className)}>
      {heart}
    </button>
  );
}
