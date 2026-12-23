import type { Metadata } from "next";

import { WishlistGrid } from "@/components/wishlist/wishlist-grid";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.wishlist.title };

export default function WishlistPage() {
  return (
    <div className="container-page py-8">
      <h1 className="type-title">
        {t.wishlist.title}
      </h1>
      <div className="mt-8">
        <WishlistGrid />
      </div>
    </div>
  );
}
