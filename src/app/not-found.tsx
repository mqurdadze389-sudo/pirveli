import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/i18n/ka";
import { SearchForm } from "@/components/layout/search-form";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: t.notFound.title };

export default function NotFound() {
  return (
    <div className="container-page flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-xl text-center">
        <p className="text-[8rem] font-bold leading-none text-olive-soft tabular-nums sm:text-[11rem]" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 type-title">
          {t.notFound.title}
        </h1>
        <p className="mx-auto mt-4 type-lead text-muted-foreground">{t.notFound.text}</p>

        <SearchForm className="mt-9" />

        <div className="mt-5 flex flex-wrap justify-center gap-x-2">
          <Link href="/" className={buttonVariants({ variant: "link" })}>
            {t.notFound.home}
          </Link>
          <Link href="/search" className={buttonVariants({ variant: "link" })}>
            {t.notFound.all}
          </Link>
        </div>
      </div>
    </div>
  );
}
