import { Suspense } from "react";
import Link from "next/link";
import { ShoppingBagIcon } from "lucide-react";
import { UserMenu, UserMenuFallback } from "./user-menu";
import { siteConfig } from "@/config/site";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { DesktopSearch, MobileNavFallback, MobileNavLoader } from "./categories-menu";
import { SearchForm } from "./search-form";
import { LogoMark } from "@/components/brand/logo-mark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 text-foreground backdrop-blur">
      <div className="container-page flex h-18 items-center gap-2 lg:h-24 lg:gap-6">
        <Suspense fallback={<MobileNavFallback />}>
          <MobileNavLoader />
        </Suspense>

        <Link href="/" aria-label={siteConfig.name} className="flex items-center justify-center rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <LogoMark className="size-11 lg:size-14" />
        </Link>

        <div className="mx-auto hidden max-w-3xl flex-1 lg:block">
          <Suspense fallback={<SearchForm />}>
            <DesktopSearch />
          </Suspense>
        </div>

        <nav className="ml-auto flex items-center gap-1">
          <WishlistLink />
          <div className="hidden lg:block">
            <Suspense fallback={<UserMenuFallback />}>
              <UserMenu />
            </Suspense>
          </div>
          <Link
            href="/cart"
            aria-label={t.common.cart}
            className={buttonVariants({
              variant: "ghost",
              size: "icon-lg",
            })}
          >
            <ShoppingBagIcon />
          </Link>
        </nav>
      </div>

      <div className="container-page pb-4 lg:hidden">
        <SearchForm />
      </div>
    </header>
  );
}
