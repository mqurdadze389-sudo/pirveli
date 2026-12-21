import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { t } from "@/i18n/ka";
import { getRepo } from "@/lib/repos";
import { firstParam } from "@/lib/search-params";
import { CategoryChips } from "@/components/catalog/category-chips";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortLinks, parseSort } from "@/components/catalog/sort-links";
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
            <Skeleton className="h-12 w-full max-w-md rounded-full bg-sand-deep" />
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
        <h1 className="font-display text-4xl break-words sm:text-5xl">
          {q ? (
            <>
              {t.catalog.resultsFor} „{q}“
            </>
          ) : (
            (category ? category.name : maxGel ? t.catalog.upTo(maxGel) : t.catalog.allProducts)
          )}
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">{t.catalog.count(products.length)}</p>
      </div>

      <div className="mt-6">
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
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-olive-soft/50 px-4 text-sm transition-colors hover:bg-olive-soft focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
              >
                {f.label}
                <span aria-hidden className="text-lg leading-none text-olive">
                  ×
                </span>
                <span className="sr-only">(ფილტრის მოხსნა)</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {products.length > 0 ? (
        <>
          <div className="mt-6">
            <SortLinks basePath="/search" current={sort} params={{ q, max: maxGel?.toString(), category: category?.slug }} />
          </div>
          <div className="mt-4">
            <ProductGrid products={products} />
          </div>
        </>
      ) : (
        <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
          <p className="font-medium">{t.catalog.emptySearch}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t.catalog.emptySearchHint}</p>
          {(q || category || maxGel) && (
            <div className="mt-3 flex flex-wrap justify-center gap-x-6 text-sm">
              {category && (
                <Link
                  href={searchHref({ ...current, category: undefined })}
                  className="inline-flex min-h-11 items-center underline underline-offset-4"
                >
                  ყველა კატეგორიაში ძებნა
                </Link>
              )}
              <Link href="/search" className="inline-flex min-h-11 items-center underline underline-offset-4">
                ფილტრების გასუფთავება
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}
