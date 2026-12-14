import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product/product-card";
import { getHomeData } from "@/lib/queries/home";

export default function HomePage() {
  return (
    <>
      {/* Static hero: part of the prerendered shell. */}
      <section className="border-b bg-muted/40">
        <div className="container-page py-16 sm:py-24">
          <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground sm:text-lg">{t.home.heroSubtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/search" className={buttonVariants({ size: "lg", className: "px-5" })}>
              {t.home.heroCta}
            </Link>
            <Link
              href="/sell"
              className={buttonVariants({ size: "lg", variant: "outline", className: "px-5" })}
            >
              {t.home.sellCta}
            </Link>
          </div>
        </div>
      </section>

      {/* Live catalog data: streamed in at request time. */}
      <Suspense fallback={<CatalogSkeleton />}>
        <HomeCatalog />
      </Suspense>
    </>
  );
}

async function HomeCatalog() {
  // Mongoose isn't a fetch(), so tell Next this reads request-time data.
  await connection();
  const { categories, products, dbError } = await getHomeData();

  return (
    <>
      {dbError && process.env.NODE_ENV !== "production" && (
        <div className="container-page mt-6">
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Database not reachable. Set <code>MONGODB_URI</code> in <code>.env.local</code> (see{" "}
            <code>.env.example</code>) and check <code>/api/health</code>.
          </p>
        </div>
      )}

      {categories.length > 0 && (
        <section className="container-page mt-12">
          <h2 className="text-xl font-semibold">{t.home.categoriesTitle}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/c/${c.slug}`}
                className="rounded-full border px-4 py-2 text-sm transition-colors hover:bg-muted"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-page mt-12">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">{t.home.newArrivals}</h2>
          <Link href="/search" className="text-sm text-muted-foreground hover:text-foreground">
            {t.common.seeAll}
          </Link>
        </div>
        {products.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">{t.home.emptyProducts}</p>
        )}
      </section>
    </>
  );
}

function CatalogSkeleton() {
  return (
    <section className="container-page mt-12">
      <Skeleton className="h-6 w-40" />
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mt-2 h-4 w-3/4" />
            <Skeleton className="mt-1 h-4 w-1/3" />
          </div>
        ))}
      </div>
    </section>
  );
}
