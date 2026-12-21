import Link from "next/link";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";
import type { ProductSort } from "@/lib/repos";

const SORTS: ProductSort[] = ["new", "price_asc", "price_desc"];

export function parseSort(value: string | undefined): ProductSort {
  return SORTS.includes(value as ProductSort) ? (value as ProductSort) : "new";
}

/** Sort options as plain links, so they work without JavaScript and keep other query params. */
export function SortLinks({
  basePath,
  current,
  params = {},
}: {
  basePath: string;
  current: ProductSort;
  params?: Record<string, string | undefined>;
}) {
  return (
    <nav aria-label={t.catalog.sortLabel} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-1 text-muted-foreground">{t.catalog.sortLabel}:</span>
      {SORTS.map((s) => {
        const entries: Record<string, string | undefined> = { ...params, sort: s === "new" ? undefined : s };
        const query = new URLSearchParams(
          Object.entries(entries).filter((e): e is [string, string] => Boolean(e[1])),
        ).toString();
        const active = s === current;
        return (
          <Link
            key={s}
            href={query ? `${basePath}?${query}` : basePath}
            aria-current={active ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full px-4 transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
              active ? "bg-olive font-medium text-sand-light" : "text-muted-foreground hover:bg-sand-deep hover:text-foreground",
            )}
          >
            {t.catalog.sort[s]}
          </Link>
        );
      })}
    </nav>
  );
}
