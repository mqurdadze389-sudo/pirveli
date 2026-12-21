import Link from "next/link";
import { t } from "@/i18n/ka";

// shortcut: placeholder until the owner supplies real legal/contact text; replace before launch.
export function InfoPage({ title }: { title: string }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <nav aria-label="breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.catalog.home}
        </Link>
        {" / "}
        <span aria-current="page" className="text-foreground">
          {title}
        </span>
      </nav>
      <div className="mt-4 max-w-prose">
        <h1 className="font-display text-4xl leading-none sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-foreground">{t.info.preparing}</p>
      </div>
    </div>
  );
}
