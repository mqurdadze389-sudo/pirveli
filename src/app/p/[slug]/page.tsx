import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PackageIcon, SparklesIcon, TruckIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { getRepo, type ProductDetail } from "@/lib/repos";
import { imageUrl } from "@/lib/image-url";
import { formatPrice } from "@/lib/money";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { Gallery } from "./gallery";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  await connection();
  const [{ slug }, repo] = await Promise.all([params, getRepo()]);
  const product = await repo.getProduct(slug);
  return product ? { title: product.title } : {};
}

export default function ProductPage({ params }: PageProps<"/p/[slug]">) {
  return (
    <div className="container-page py-8">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductBody params={params} />
      </Suspense>
    </div>
  );
}

async function ProductBody({ params }: Pick<PageProps<"/p/[slug]">, "params">) {
  await connection();
  const [{ slug }, repo] = await Promise.all([params, getRepo()]);
  const product = await repo.getProduct(slug);
  if (!product) notFound();

  return (
    <>
      <PageBreadcrumb label={product.category.name} href={`/c/${product.category.slug}`} />

      <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16">
        <Gallery images={product.images} title={product.title} />

        {/* Details */}
        <div className="min-w-0 self-start">
          <Link
            href={`/shop/${product.shop.slug}`}
            className="flex min-h-11 w-fit items-center gap-3 font-medium text-olive underline-offset-4 hover:underline"
          >
            <Avatar aria-hidden>
              {product.shop.logo && <AvatarImage src={imageUrl(product.shop.logo, 120)} alt="" />}
              <AvatarFallback>{product.shop.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="sr-only">{t.product.shop}: </span>
            {product.shop.name}
          </Link>
          <h1 className="mt-2 type-section break-words">{product.title}</h1>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{priceLabel(product)}</p>
          <StockNote product={product} />

          {product.options.length > 0 && (
            <dl className="mt-7 grid gap-2">
              {product.options.map((o) => (
                <div key={o.name}>
                  <dt className="inline font-medium">{o.name}: </dt>
                  <dd className="inline">
                    {o.values.map((v, i) => {
                      const soldOut = isValueSoldOut(product, o.name, v);
                      return (
                        <span key={v}>
                          {i > 0 && <span aria-hidden className="text-muted-foreground"> · </span>}
                          <span className={soldOut ? "text-muted-foreground line-through" : undefined}>{v}</span>
                          {soldOut && <span className="sr-only"> ({t.product.outOfStock})</span>}
                          {i < o.values.length - 1 && <span className="sr-only">,</span>}
                        </span>
                      );
                    })}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {product.description && (
            <div className="mt-6">
              <h2 className="sr-only">{t.product.description}</h2>
              <p className="max-w-prose leading-relaxed whitespace-pre-line break-words text-foreground">
                {product.description}
              </p>
            </div>
          )}

          {product.personalization.enabled && (
            <Alert role="note" className="mt-7">
              <SparklesIcon aria-hidden />
              <AlertDescription>
                {product.personalization.required ? t.product.personalizationRequired : t.product.personalization}
                {product.personalization.label && `: ${product.personalization.label}`} (
                {t.product.upTo(product.personalization.maxLength)})
              </AlertDescription>
            </Alert>
          )}

          <div className="mt-8 grid gap-3">
            <Button
              size="lg"
              className="w-full"
              disabled
              aria-describedby="buying-soon"
            >
              {t.product.addToCart}
            </Button>
            <WishlistButton
              variant="full"
              product={{
                id: product.id,
                slug: product.slug,
                title: product.title,
                price: product.variants.length ? Math.min(...product.variants.map((v) => v.price)) : product.price,
                image: product.images[0] ?? null,
                shopName: product.shop.name,
              }}
            />
            <p id="buying-soon" className="text-center text-sm text-muted-foreground">
              {t.product.buyingSoon}
            </p>
          </div>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <TruckIcon className="size-6 text-olive" aria-hidden /> {t.product.shipping}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-base">
              <dl className="grid grid-cols-[1fr_auto] gap-y-2.5 tabular-nums">
                <dt className="text-muted-foreground">{t.product.tbilisi}</dt>
                <dd>{formatPrice(product.shop.shipping.tbilisi)}</dd>
                <dt className="text-muted-foreground">{t.product.regions}</dt>
                <dd>{formatPrice(product.shop.shipping.regions)}</dd>
              </dl>
              <p className="mt-5 flex items-center gap-3 text-muted-foreground">
                <PackageIcon className="size-5 shrink-0" aria-hidden /> {t.product.processing(product.shop.shipping.processingDays)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

/** "45,00 ₾" or a range "95,00 – 105,00 ₾" when variants differ in price. */
function priceLabel(p: ProductDetail): string {
  if (p.variants.length === 0) return formatPrice(p.price);
  const prices = p.variants.map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`;
}

function totalStock(p: ProductDetail): number | null {
  const stocks = p.variants.length ? p.variants.map((v) => v.stock) : [p.stock];
  if (stocks.some((s) => s === null)) return null; // made to order
  return stocks.reduce<number>((sum, s) => sum + (s ?? 0), 0);
}

function StockNote({ product }: { product: ProductDetail }) {
  const stock = totalStock(product);
  const text =
    stock === null
      ? t.product.madeToOrder
      : stock === 0
        ? t.product.outOfStock
        : stock <= 3
          ? t.product.lowStock(stock)
          : t.product.inStock(stock);
  return <p className={`mt-2 ${stock === 0 ? "text-destructive" : "text-muted-foreground"}`}>{text}</p>;
}

/** A value is sold out when every variant carrying it has stock 0. */
function isValueSoldOut(p: ProductDetail, option: string, value: string): boolean {
  const withValue = p.variants.filter((v) => v.optionValues[option] === value);
  return withValue.length > 0 && withValue.every((v) => v.stock === 0);
}

function ProductSkeleton() {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16">
      <Skeleton className="aspect-square w-full rounded-3xl" />
      <div className="grid content-start gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-10 w-36" />
        <Skeleton className="mt-6 h-14 w-full rounded-full" />
      </div>
    </div>
  );
}
