import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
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
      className="-mx-5 flex gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {categories.map((c) => {
        const active = c.slug === activeSlug;
        return (
          <Link
            key={c.id}
            href={hrefFor(c.slug)}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "outline", className: "h-12 px-6" })}
          >
            {c.name}
          </Link>
        );
      })}
    </nav>
  );
}
