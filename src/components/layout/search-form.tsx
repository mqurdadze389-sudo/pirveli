import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";

type Category = { id: string | number; name: string; slug: string };

/**
 * Header search (GET /search). With `categories` it shows a category picker at the
 * left end of the field, so a search can be limited to one category.
 */
export function SearchForm({ categories, className }: { categories?: Category[]; className?: string }) {
  return (
    <form
      action="/search"
      role="search"
      className={cn(
        "flex h-11 items-center rounded-full border border-border bg-card p-1 focus-within:ring-3 focus-within:ring-ring/60 lg:h-10",
        className,
      )}
    >
      {categories && categories.length > 0 && (
        <div className="relative flex h-full shrink-0 items-center border-r border-border">
          <select
            name="category"
            defaultValue=""
            aria-label={t.nav.categories}
            className="h-full max-w-52 cursor-pointer appearance-none truncate rounded-l-full field-sizing-content bg-transparent pr-8 pl-3 text-xs font-medium outline-none hover:bg-sand-deep"
          >
            <option value="">{t.nav.allCategories}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDownIcon aria-hidden className="pointer-events-none absolute right-2.5 size-3.5 text-foreground" />
        </div>
      )}
      <label className="flex min-w-0 flex-1 items-center">
        <input
          name="q"
          type="search"
          placeholder={t.common.searchPlaceholder}
          aria-label={t.common.search}
          className="h-full w-full min-w-0 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>
      <button
        type="submit"
        aria-label={t.common.search}
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-olive text-sand-light outline-none hover:bg-olive-deep focus-visible:ring-3 focus-visible:ring-ring/60 lg:size-8"
      >
        <SearchIcon aria-hidden className="size-4" />
      </button>
    </form>
  );
}
