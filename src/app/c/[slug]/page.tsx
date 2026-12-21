import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { t } from "@/i18n/ka";
import { getRepo } from "@/lib/repos";
import { firstParam } from "@/lib/search-params";
import { CategoryChips } from "@/components/catalog/category-chips";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortLinks, parseSort } from "@/components/catalog/sort-links";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const [{ slug }, repo] = await Promise.all([params, getRepo()]);
  const category = await repo.getCategory(slug);
  return category ? { title: category.name } : {};
}

export default function CategoryPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  return (
    <div className="container-page py-8">
      <Suspense
        fallback={
          <>
            <Skeleton className="h-12 w-64 rounded-full bg-sand-deep" />
            <div className="mt-8">
              <GridSkeleton />
            </div>
          </>
        }
      >
        <CategoryBody params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryBody({ params, searchParams }: PageProps<"/c/[slug]">) {
  await connection();
  const [{ slug }, sp, repo] = await Promise.all([params, searchParams, getRepo()]);
  const category = await repo.getCategory(slug);
  if (!category) notFound();

  const sort = parseSort(firstParam(sp.sort));
  const [categories, products] = await Promise.all([
    repo.listCategories(),
    repo.listProducts({ categoryId: category.id, sort }),
  ]);

  return (
    <>
      <nav aria-label="breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.catalog.home}
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        <span aria-current="page" className="text-foreground">
          {category.name}
        </span>
      </nav>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl break-words sm:text-5xl">
          {category.name}
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">{t.catalog.count(products.length)}</p>
      </div>

      <div className="mt-6">
        <CategoryChips categories={categories} activeSlug={category.slug} />
      </div>

      {products.length > 0 ? (
        <>
          <div className="mt-6">
            <SortLinks basePath={`/c/${category.slug}`} current={sort} />
          </div>
          <div className="mt-4">
            <ProductGrid products={products} />
          </div>
        </>
      ) : (
        <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
          <p>{t.catalog.emptyCategory}</p>
          <Link href="/search" className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
            {t.notFound.all}
          </Link>
        </div>
      )}
    </>
  );
}
