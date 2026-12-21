import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.sell.title };

export default function SellPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="font-display text-4xl leading-none sm:text-5xl">
        {t.sell.title}
      </h1>
      <p className="mt-4 max-w-prose text-foreground">{t.sell.intro}</p>

      <h2 className="mt-12 font-display text-2xl leading-none sm:text-3xl">
        {t.sell.stepsTitle}
      </h2>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {t.sell.steps.map((step, i) => (
          <li key={step} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-olive-soft font-display text-lg leading-none text-olive-deep tabular-nums"
            >
              {i + 1}
            </span>
            <span className="pt-1.5">{step}</span>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm text-muted-foreground">{t.sell.formSoon}</p>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link href="/register" className={buttonVariants({ size: "lg", className: "h-11 rounded-full bg-olive px-5 text-sand-light hover:bg-olive-deep" })}>
          {t.sell.ctaRegister}
        </Link>
        <p className="text-sm">
          {t.auth.haveAccount}{" "}
          <Link href="/login?next=/account" className="underline underline-offset-4">
            {t.auth.loginTitle}
          </Link>
        </p>
      </div>
    </div>
  );
}
