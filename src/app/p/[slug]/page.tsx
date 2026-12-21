import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PackageIcon, SparklesIcon, TruckIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { getRepo, type ProductDetail } from "@/lib/repos";
import { formatPrice } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { Gallery } from "./gallery";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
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
      <nav aria-label="breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.catalog.home}
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <Link href={`/c/${product.category.slug}`} className="underline-offset-4 hover:text-foreground hover:underline">
          {product.category.name}
        </Link>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12">
        <Gallery images={product.images} title={product.title} />

        {/* Details */}
        <div className="min-w-0 self-start">
          <p className="text-sm font-medium text-olive">
            <span className="sr-only">{t.product.shop}: </span>
            {product.shop.name}
          </p>
          <h1 className="mt-2 font-display text-4xl break-words sm:text-5xl">{product.title}</h1>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{priceLabel(product)}</p>
          <StockNote product={product} />

          {product.options.length > 0 && (
            <dl className="mt-6 grid gap-1.5 text-base">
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
              <p className="max-w-prose text-base leading-relaxed whitespace-pre-line break-words text-foreground">
                {product.description}
              </p>
            </div>
          )}

          {product.personalization.enabled && (
            <p className="mt-6 flex items-start gap-2 rounded-2xl border border-border bg-card p-4 text-sm">
              <SparklesIcon className="mt-0.5 size-4 shrink-0 text-olive" aria-hidden />
              <span>
                {product.personalization.required ? t.product.personalizationRequired : t.product.personalization}
                {product.personalization.label && `: ${product.personalization.label}`} (
                {t.product.upTo(product.personalization.maxLength)})
              </span>
            </p>
          )}

          <div className="mt-6 grid gap-2">
            <Button
              size="lg"
              className="h-11 w-full rounded-full bg-olive text-sand-light hover:bg-olive-deep disabled:cursor-not-allowed disabled:opacity-45"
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

          <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <TruckIcon className="size-4 text-olive" aria-hidden /> {t.product.shipping}
            </p>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1.5 tabular-nums">
              <dt className="text-muted-foreground">{t.product.tbilisi}</dt>
              <dd>{formatPrice(product.shop.shipping.tbilisi)}</dd>
              <dt className="text-muted-foreground">{t.product.regions}</dt>
              <dd>{formatPrice(product.shop.shipping.regions)}</dd>
            </dl>
            <p className="mt-3 flex items-center gap-2 text-muted-foreground">
              <PackageIcon className="size-4" aria-hidden /> {t.product.processing(product.shop.shipping.processingDays)}
            </p>
          </div>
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
  return <p className={`mt-1 text-sm ${stock === 0 ? "text-destructive" : "text-muted-foreground"}`}>{text}</p>;
}

/** A value is sold out when every variant carrying it has stock 0. */
function isValueSoldOut(p: ProductDetail, option: string, value: string): boolean {
  const withValue = p.variants.filter((v) => v.optionValues[option] === value);
  return withValue.length > 0 && withValue.every((v) => v.stock === 0);
}

function ProductSkeleton() {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12">
      <Skeleton className="aspect-square w-full rounded-2xl bg-sand-deep" />
      <div className="grid content-start gap-3">
        <Skeleton className="h-4 w-32 rounded-2xl bg-sand-deep" />
        <Skeleton className="h-8 w-3/4 rounded-2xl bg-sand-deep" />
        <Skeleton className="h-7 w-28 rounded-2xl bg-sand-deep" />
        <Skeleton className="mt-6 h-11 w-full rounded-2xl bg-sand-deep" />
      </div>
    </div>
  );
}
