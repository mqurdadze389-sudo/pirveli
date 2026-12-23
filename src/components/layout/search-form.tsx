import { SearchIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

type Category = { id: string | number; name: string; slug: string };

/**
 * Site search (GET /search). With `categories` it shows a category picker at the
 * left end of the field, so a search can be limited to one category.
 */
export function SearchForm({ categories, className }: { categories?: Category[]; className?: string }) {
  const options = [
    { value: "", label: t.nav.allCategories },
    ...(categories ?? []).map((c) => ({ value: c.slug, label: c.name })),
  ];
  return (
    <form action="/search" role="search" className={cn("w-full", className)}>
      <InputGroup className="h-14 rounded-full border-border bg-card p-1">
        {options.length > 1 && (
          <>
            <Select name="category" defaultValue="" items={options}>
              <SelectTrigger
                aria-label={t.nav.categories}
                className="max-w-60 shrink-0 rounded-full border-0 pl-5 font-medium text-foreground data-placeholder:text-foreground hover:bg-muted data-[size=default]:h-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false} sideOffset={10} className="min-w-64">
                <SelectGroup>
                  {options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Separator orientation="vertical" className="mx-1 my-2" />
          </>
        )}
        <InputGroupInput
          name="q"
          type="search"
          placeholder={t.common.searchPlaceholder}
          aria-label={t.common.search}
        />
        <Button type="submit" size="icon" aria-label={t.common.search}>
          <SearchIcon aria-hidden />
        </Button>
      </InputGroup>
    </form>
  );
}
