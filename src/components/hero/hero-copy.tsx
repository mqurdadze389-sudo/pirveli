import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Hero headline; one word picked out in the accent colour. */
export function HeroTitle({ className }: { className?: string }) {
  const { heroTitle, heroTitleAccent } = t.home;
  const [before, after] = heroTitle.split(heroTitleAccent);
  return (
    <h1 className={cn("type-hero text-olive-deep", className)}>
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
        className={buttonVariants({ size: "lg" })}
      >
        {t.home.heroCta}
        <ArrowRightIcon aria-hidden />
      </Link>
      <Link
        href="#makers"
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        {t.home.makersTitle}
      </Link>
    </div>
  );
}
