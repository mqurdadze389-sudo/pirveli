import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n/ka";

/** Previous and next page, keeping the current filters. */
export function Pager({
  basePath,
  params,
  page,
  pages,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;
  const href = (n: number) => `${basePath}?${new URLSearchParams({ ...params, page: String(n) })}`;
  const className = buttonVariants({ variant: "outline" });
  return (
    <nav aria-label={t.admin.page(page, pages)} className="flex flex-wrap items-center justify-center gap-4">
      {page > 1 && (
        <Link href={href(page - 1)} className={className}>
          <ChevronLeftIcon aria-hidden /> {t.admin.prev}
        </Link>
      )}
      <span className="tabular-nums">{t.admin.page(page, pages)}</span>
      {page < pages && (
        <Link href={href(page + 1)} className={className}>
          {t.admin.next} <ChevronRightIcon aria-hidden />
        </Link>
      )}
    </nav>
  );
}
