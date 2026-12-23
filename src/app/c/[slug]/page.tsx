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
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  await connection();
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
            <Skeleton className="h-14 w-72" />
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
      <PageBreadcrumb label={category.name} />

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="type-title break-words">
          {category.name}
        </h1>
        <p className="text-muted-foreground tabular-nums">{t.catalog.count(products.length)}</p>
      </div>

      <div className="mt-8">
        <CategoryChips categories={categories} activeSlug={category.slug} />
      </div>

      {products.length > 0 ? (
        <>
          <div className="mt-8">
            <SortLinks basePath={`/c/${category.slug}`} current={sort} />
          </div>
          <div className="mt-6">
            <ProductGrid products={products} />
          </div>
        </>
      ) : (
        <Card className="mt-10 py-0">
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{t.catalog.emptyCategory}</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Link href="/search" className={buttonVariants({ variant: "outline", size: "lg" })}>
                {t.notFound.all}
              </Link>
            </EmptyContent>
          </Empty>
        </Card>
      )}
    </>
  );
}
