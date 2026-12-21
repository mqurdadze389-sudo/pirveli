import Link from "next/link";
import { cn } from "@/lib/utils";
import type { HomeCategory } from "@/lib/repos";

/** Category tags; one scrolling row on phones, wrapping from sm up. The current one is marked for everyone. */
export function CategoryChips({
  categories,
  activeSlug,
  hrefFor = (slug) => `/c/${slug}`,
}: {
  categories: HomeCategory[];
  activeSlug?: string;
  hrefFor?: (slug: string) => string;
}) {
  return (
    <nav
      aria-label="კატეგორიები"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
    >
      {categories.map((c) => {
        const active = c.slug === activeSlug;
        return (
          <Link
            key={c.id}
            href={hrefFor(c.slug)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
              active ? "bg-olive text-sand-light hover:bg-olive-deep" : "bg-card hover:bg-sand-deep",
            )}
          >
            {c.name}
          </Link>
        );
      })}
    </nav>
  );
}
