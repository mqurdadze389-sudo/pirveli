import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";

/** Hero headline; one word picked out in the accent colour. */
export function HeroTitle({ className }: { className?: string }) {
  const { heroTitle, heroTitleAccent } = t.home;
  const [before, after] = heroTitle.split(heroTitleAccent);
  return (
    <h1 className={cn("font-display text-4xl text-balance text-olive-deep sm:text-5xl lg:text-[3.4rem] xl:text-[4.25rem]", className)}>
      {before}
      <span className="text-olive">{heroTitleAccent}</span>
      {after}
    </h1>
  );
}

export function HeroActions({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <Link
        href="/search"
        className="inline-flex h-12 items-center gap-2 rounded-full bg-olive-deep px-6 font-medium text-sand-light transition-colors hover:bg-olive"
      >
        {t.home.heroCta}
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
      <Link
        href="#makers"
        className="inline-flex h-12 items-center rounded-full border border-border bg-card px-6 font-medium transition-colors hover:bg-sand-deep"
      >
        {t.home.makersTitle}
      </Link>
    </div>
  );
}
