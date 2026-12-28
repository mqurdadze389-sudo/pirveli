import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { t } from "@/i18n/ka";
import { imageUrl } from "@/lib/image-url";
import { getRepo } from "@/lib/repos";

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  await connection();
  const [{ slug }, repo] = await Promise.all([params, getRepo()]);
  const shop = await repo.getShop(slug);
  return shop ? { title: shop.name } : {};
}

export default function ShopPage({ params }: PageProps<"/shop/[slug]">) {
  return (
    <div className="container-page py-8">
      <Suspense fallback={<GridSkeleton />}>
        <ShopBody params={params} />
      </Suspense>
    </div>
  );
}

async function ShopBody({ params }: Pick<PageProps<"/shop/[slug]">, "params">) {
  await connection();
  const [{ slug }, repo] = await Promise.all([params, getRepo()]);
  const shop = await repo.getShop(slug);
  if (!shop) notFound();
  const products = await repo.listProducts({ shopId: shop.id });

  return (
    <>
      {shop.banner && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(shop.banner, 1600)} alt="" className="mb-8 aspect-[2/1] w-full rounded-3xl bg-sand-deep object-cover sm:aspect-[4/1]" />
      )}
      <div className="flex items-center gap-5">
        <Avatar className="size-20 text-3xl sm:size-28">
          {shop.logo && <AvatarImage src={imageUrl(shop.logo, 300)} alt="" />}
          <AvatarFallback>{shop.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="type-title break-words">{shop.name}</h1>
          <p className="mt-1 text-muted-foreground tabular-nums">{t.catalog.count(products.length)}</p>
        </div>
      </div>
      {shop.bio && <p className="mt-6 max-w-prose whitespace-pre-line break-words">{shop.bio}</p>}
      <div className="mt-10">
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <p className="text-lg text-muted-foreground">{t.home.emptyProducts}</p>
        )}
      </div>
    </>
  );
}
