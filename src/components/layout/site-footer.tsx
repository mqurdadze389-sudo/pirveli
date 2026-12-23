import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { t } from "@/i18n/ka";
import { Separator } from "@/components/ui/separator";
import { LogoMark } from "@/components/brand/logo-mark";

const columns = [
  {
    title: t.footer.shop,
    links: [
      { href: "/search", label: t.nav.allProducts },
      { href: "/wishlist", label: t.nav.wishlist },
      { href: "/cart", label: t.common.cart },
    ],
  },
  {
    title: t.footer.sell,
    links: [{ href: "/sell", label: t.nav.openShop }],
  },
  {
    title: t.footer.help,
    links: [
      { href: "/terms", label: t.footer.terms },
      { href: "/privacy", label: t.footer.privacy },
      { href: "/contact", label: t.footer.contact },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-28 rounded-t-[2rem] bg-olive-deep text-sand-light">
      <div className="container-page grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <LogoMark className="size-16 [&_rect]:fill-olive" />
          <p className="sr-only">{siteConfig.name}</p>
          <p className="mt-4 max-w-xs text-sand-light/75">{t.footer.tagline}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="author text-sm text-sand-light/75">{col.title}</p>
            <ul className="mt-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-11 items-center text-sand-light underline-offset-4 hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-page text-sm text-sand-light/75">
        <Separator className="bg-sand-light/15" />
        <p className="py-6">
          © <CopyrightYear /> {siteConfig.name}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}

/** Cached so the footer stays in the static shell; refreshed daily. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
