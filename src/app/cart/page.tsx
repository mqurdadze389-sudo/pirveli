import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBagIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const metadata: Metadata = { title: t.cart.title };

/** Online ordering isn't built yet, so the cart is always empty. */
export default function CartPage() {
  return (
    <div className="container-page py-8">
      <h1 className="type-title">
        {t.cart.title}
      </h1>
      <Card className="mt-8 py-0">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>{t.cart.empty}</EmptyTitle>
            <EmptyDescription>{t.cart.soon}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/search" className={buttonVariants({ size: "lg" })}>
              {t.cart.browse}
            </Link>
          </EmptyContent>
        </Empty>
      </Card>
    </div>
  );
}
