import type { Metadata } from "next";

import { WishlistGrid } from "@/components/wishlist/wishlist-grid";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.wishlist.title };

export default function WishlistPage() {
  return (
    <div className="container-page py-8">
      <h1 className="font-display text-4xl leading-none sm:text-5xl">
        {t.wishlist.title}
      </h1>
      <div className="mt-6">
        <WishlistGrid />
      </div>
    </div>
  );
}
