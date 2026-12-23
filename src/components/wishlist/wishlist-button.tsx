"use client";

import type { MouseEvent } from "react";
import { HeartIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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

  const heart = <HeartIcon className={cn(saved && "fill-current text-olive")} aria-hidden />;

  if (variant === "full") {
    return (
      <Button variant="outline" size="lg" aria-pressed={saved} onClick={onClick} className={cn("w-full", className)}>
        {heart}
        {label}
      </Button>
    );
  }

  return (
    <Button variant="outline" size="icon" aria-label={label} aria-pressed={saved} onClick={onClick} className={className}>
      {heart}
    </Button>
  );
}
