import { Suspense } from "react";
import Link from "next/link";
import { SearchIcon, ShoppingBagIcon } from "lucide-react";
import { UserMenu, UserMenuFallback } from "./user-menu";
import { siteConfig } from "@/config/site";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <MobileNav />

        <Link href="/" className="text-lg font-semibold tracking-tight">
          {siteConfig.name}
        </Link>

        <form action="/search" className="relative mx-auto hidden w-full max-w-xl md:block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.search}
            className="h-10 rounded-full pl-9"
          />
        </form>

        <nav className="ml-auto flex items-center gap-1">
          <Link
            href="/sell"
            className={buttonVariants({ variant: "ghost", className: "hidden lg:inline-flex" })}
          >
            {t.nav.openShop}
          </Link>
          <Suspense fallback={<UserMenuFallback />}>
            <UserMenu />
          </Suspense>
          <Link
            href="/cart"
            aria-label={t.common.cart}
            className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
          >
            <ShoppingBagIcon className="size-5" />
          </Link>
        </nav>
      </div>

      {/* Mobile search */}
      <div className="container-page pb-3 md:hidden">
        <form action="/search" className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.search}
            className="h-10 rounded-full pl-9"
          />
        </form>
      </div>
    </header>
  );
}
