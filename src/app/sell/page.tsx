import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.sell.title };

export default function SellPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="type-title">
        {t.sell.title}
      </h1>
      <p className="mt-4 type-lead text-muted-foreground">{t.sell.intro}</p>

      <h2 className="mt-12 type-section">
        {t.sell.stepsTitle}
      </h2>
      <ol className="mt-7 grid gap-5 sm:grid-cols-2">
        {t.sell.steps.map((step, i) => (
          <li key={step} className="grid">
            <Card>
              <CardContent className="flex items-center gap-5 text-lg">
                <Avatar size="lg" aria-hidden>
                  <AvatarFallback className="bg-olive-soft text-olive-deep tabular-nums">{i + 1}</AvatarFallback>
                </Avatar>
                {step}
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>

      <p className="mt-7 text-muted-foreground">{t.sell.formSoon}</p>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link href="/register" className={buttonVariants({ size: "lg" })}>
          {t.sell.ctaRegister}
        </Link>
        <p>
          {t.auth.haveAccount}{" "}
          <Link href="/login?next=/account" className="underline underline-offset-4">
            {t.auth.loginTitle}
          </Link>
        </p>
      </div>
    </div>
  );
}
