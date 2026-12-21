import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: t.notFound.title };

export default function NotFound() {
  return (
    <div className="container-page flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-md text-center">
        <p className="font-display text-[8rem] leading-none text-olive-soft tabular-nums sm:text-[11rem]" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 font-display text-3xl leading-none sm:text-4xl">
          {t.notFound.title}
        </h1>
        <p className="mt-3 text-foreground">{t.notFound.text}</p>

        <form action="/search" role="search" className="mt-8 flex gap-2">
          <div className="relative flex-1">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              name="q"
              type="search"
              placeholder={t.common.searchPlaceholder}
              aria-label={t.common.search}
              className="h-11 rounded-full border border-border bg-card pl-9"
            />
          </div>
          <Button type="submit" size="lg" className="h-11 rounded-full bg-olive px-5 text-sand-light hover:bg-olive-deep">
            {t.common.search}
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap justify-center gap-x-6">
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:decoration-olive">
            {t.notFound.home}
          </Link>
          <Link href="/search" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:decoration-olive">
            {t.notFound.all}
          </Link>
        </div>
      </div>
    </div>
  );
}
