import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { t } from "@/i18n/ka";

const columns = [
  {
    title: t.footer.shop,
    links: [
      { href: "/search", label: t.nav.categories },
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
    <footer className="mt-16 border-t bg-muted/40">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-semibold">{siteConfig.name}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t.footer.tagline}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-medium">{col.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-page border-t py-4 text-xs text-muted-foreground">
        © <CopyrightYear /> {siteConfig.name}. {t.footer.rights}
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
