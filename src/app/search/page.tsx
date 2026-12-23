import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { XIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { getRepo } from "@/lib/repos";
import { firstParam } from "@/lib/search-params";
import { CategoryChips } from "@/components/catalog/category-chips";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortLinks, parseSort } from "@/components/catalog/sort-links";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: t.catalog.allProducts };

type Filters = { q?: string; max?: string; sort?: string; category?: string };

/** /search URL for the given filters; empty values are dropped. */
function searchHref(filters: Filters): string {
  const query = new URLSearchParams(
    Object.entries(filters).filter((e): e is [string, string] => Boolean(e[1])),
  ).toString();
  return query ? `/search?${query}` : "/search";
}

/** /search?q=…&sort=… — with no query it lists everything ("all items"). */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="container-page py-8">
      <Suspense
        fallback={
          <>
            <Skeleton className="h-14 w-full max-w-lg" />
            <div className="mt-8">
              <GridSkeleton />
            </div>
          </>
        }
      >
        <SearchBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchBody({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  await connection();
  const [sp, repo] = await Promise.all([searchParams, getRepo()]);
  const q = firstParam(sp.q)?.trim().slice(0, 100) || undefined;
  const sort = parseSort(firstParam(sp.sort));
  const maxGel = Number(firstParam(sp.max)) || undefined; // budget filter in whole lari, e.g. ?max=50
  const categorySlug = firstParam(sp.category) || undefined; // from the header's category picker
  const category = categorySlug ? await repo.getCategory(categorySlug) : null;
  const [categories, products] = await Promise.all([
    repo.listCategories(),
    repo.listProducts({ q, sort, maxPrice: maxGel && maxGel * 100, categoryId: category?.id }),
  ]);

  const current: Filters = {
    q,
    max: maxGel?.toString(),
    sort: sort === "new" ? undefined : sort,
    category: category?.slug,
  };
  const active = [
    category && { label: category.name, href: searchHref({ ...current, category: undefined }) },
    maxGel && { label: `≤ ${maxGel} ₾`, href: searchHref({ ...current, max: undefined }) },
  ].filter((f): f is { label: string; href: string } => Boolean(f));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="type-title break-words">
          {q ? (
            <>
              {t.catalog.resultsFor} „{q}“
            </>
          ) : (
            (category ? category.name : maxGel ? t.catalog.upTo(maxGel) : t.catalog.allProducts)
          )}
        </h1>
        <p className="text-muted-foreground tabular-nums">{t.catalog.count(products.length)}</p>
      </div>

      <div className="mt-8">
        <CategoryChips
          categories={categories}
          activeSlug={category?.slug}
          hrefFor={(slug) => searchHref({ ...current, category: slug === category?.slug ? undefined : slug })}
        />
      </div>

      {active.length > 0 && (
        <ul aria-label="აქტიური ფილტრები" className="mt-4 flex flex-wrap gap-2">
          {active.map((f) => (
            <li key={f.href}>
              <Link
                href={f.href}
                className={buttonVariants({ variant: "secondary" })}
              >
                {f.label}
                <XIcon aria-hidden />
                <span className="sr-only">(ფილტრის მოხსნა)</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {products.length > 0 ? (
        <>
          <div className="mt-8">
            <SortLinks basePath="/search" current={sort} params={{ q, max: maxGel?.toString(), category: category?.slug }} />
          </div>
          <div className="mt-6">
            <ProductGrid products={products} />
          </div>
        </>
      ) : (
        <Card className="mt-10 py-0">
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{t.catalog.emptySearch}</EmptyTitle>
              <EmptyDescription>{t.catalog.emptySearchHint}</EmptyDescription>
            </EmptyHeader>
            {(q || category || maxGel) && (
              <EmptyContent className="max-w-none flex-row flex-wrap justify-center">
                {category && (
                  <Link
                    href={searchHref({ ...current, category: undefined })}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    ყველა კატეგორიაში ძებნა
                  </Link>
                )}
                <Link href="/search" className={buttonVariants({ variant: "outline" })}>
                  ფილტრების გასუფთავება
                </Link>
              </EmptyContent>
            )}
          </Empty>
        </Card>
      )}
    </>
  );
}
