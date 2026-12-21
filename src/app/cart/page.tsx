import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBagIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: t.cart.title };

/** Online ordering isn't built yet, so the cart is always empty. */
export default function CartPage() {
  return (
    <div className="container-page py-8">
      <h1 className="font-display text-4xl leading-none sm:text-5xl">
        {t.cart.title}
      </h1>
      <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center">
        <ShoppingBagIcon aria-hidden="true" className="mx-auto size-10 text-olive" />
        <p className="mt-4 font-medium">{t.cart.empty}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.cart.soon}</p>
        <Link href="/search" className={buttonVariants({ size: "lg", className: "mt-6 h-11 rounded-full bg-olive px-5 text-sand-light hover:bg-olive-deep" })}>
          {t.cart.browse}
        </Link>
      </div>
    </div>
  );
}
