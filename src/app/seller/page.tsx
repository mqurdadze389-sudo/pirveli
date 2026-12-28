import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon, StoreIcon } from "lucide-react";
import { FormMessage } from "@/components/auth/form-parts";
import { PRODUCT_GRID } from "@/components/catalog/product-grid";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { t } from "@/i18n/ka";
import { imageUrl } from "@/lib/image-url";
import { formatPrice } from "@/lib/money";
import { firstParam } from "@/lib/search-params";
import { requireShop } from "@/lib/seller/shop";

export const metadata: Metadata = { title: t.nav.sellerDashboard };

export default function SellerPage({ searchParams }: PageProps<"/seller">) {
  return (
    <div className="container-page py-10">
      <h1 className="type-title">{t.nav.sellerDashboard}</h1>
      <div className="mt-8 grid gap-8">
        <Suspense fallback={<GridSkeleton />}>
          <Dashboard searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/seller">, "searchParams">) {
  const [{ shop, repo }, sp] = await Promise.all([requireShop("/seller"), searchParams]);
  const products = await repo.listOwnProducts(shop.id);
  const editable = shop.status === "pending" || shop.status === "approved";

  return (
    <>
      {firstParam(sp.saved) && <FormMessage success={t.seller.saved} />}
      {shop.status !== "approved" && (
        <Alert role="status" variant={editable ? "default" : "destructive"}>
          <AlertDescription className="text-foreground">{t.seller.status[shop.status]}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-5">
          <Avatar size="lg">
            {shop.logo && <AvatarImage src={imageUrl(shop.logo.url, 200)} alt="" />}
            <AvatarFallback>{shop.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <h2 className="min-w-0 flex-1 text-2xl font-semibold break-words">{shop.name}</h2>
          <div className="flex flex-wrap gap-3">
            {shop.status === "approved" && (
              <Link href={`/shop/${shop.slug}`} className={buttonVariants({ variant: "outline" })}>
                <StoreIcon aria-hidden /> {t.seller.viewShop}
              </Link>
            )}
            {editable && (
              <Link href="/seller/shop" className={buttonVariants({ variant: "outline" })}>
                {t.seller.editShop}
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="type-section">{t.seller.products}</h2>
          {editable && (
            <Link href="/seller/products/new" className={buttonVariants({ size: "lg" })}>
              <PlusIcon aria-hidden /> {t.seller.addProduct}
            </Link>
          )}
        </div>
        {products.length === 0 ? (
          <Card className="mt-6 py-0">
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{t.seller.noProducts}</EmptyTitle>
                <EmptyDescription>{t.seller.noProductsHint}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </Card>
        ) : (
          <ul className={`mt-6 ${PRODUCT_GRID}`}>
            {products.map((p) => (
              <li key={p.id} className="grid">
                <Card size="sm" className="gap-0 py-0">
                  {p.images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(p.images[0].url, 800)} alt="" loading="lazy" className="aspect-square w-full bg-sand-deep object-cover" />
                  )}
                  <CardContent className="grid flex-1 content-start gap-2 py-4 sm:py-5">
                    <p className="line-clamp-2 font-medium break-words">{p.title}</p>
                    <p className="text-lg font-semibold tabular-nums">{formatPrice(p.price)}</p>
                    {p.status === "hidden_by_admin" && <p className="text-destructive">{t.seller.hidden}</p>}
                    {editable && (
                      <Link href={`/seller/products/${p.id}`} className={buttonVariants({ variant: "outline", className: "mt-2" })}>
                        {t.seller.edit}
                        <span className="sr-only">: {p.title}</span>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
