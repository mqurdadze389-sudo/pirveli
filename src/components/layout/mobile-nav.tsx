"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/lib/auth/actions";
import type { UserRole } from "@/models/User";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
type NavCategory = { id: string | number; name: string; slug: string };

const mainLinks = [
  { href: "/", label: t.nav.home },
  { href: "/search", label: t.nav.allProducts },
  { href: "/wishlist", label: t.nav.wishlist },
  { href: "/cart", label: t.common.cart },
];

const menuButtonClass = "lg:hidden";

export function MobileNavFallback() {
  return (
    <Button variant="ghost" size="icon-lg" className={menuButtonClass} aria-label={t.common.menu} disabled>
      <MenuIcon />
    </Button>
  );
}

export function MobileNav({
  categories,
  user,
}: {
  categories: NavCategory[];
  user: { name: string; role: UserRole } | null;
}) {
  const pathname = usePathname();

  const navLink = (href: string, label: string) => {
    const active = pathname === href;
    return (
      <SheetClose
        key={href}
        nativeButton={false}
        render={
          <Link
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 items-center rounded-xl px-3 text-base outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
              active && "bg-muted font-semibold text-olive",
            )}
          />
        }
      >
        {label}
      </SheetClose>
    );
  };

  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-lg" className={menuButtonClass} aria-label={t.common.menu} />}
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto border-r border-border bg-sand-light shadow-none">
        <SheetHeader>
          <SheetTitle>{t.common.menu}</SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-7 px-5 pb-8">
          {user ? (
            <div className="flex flex-col">
              <p className="truncate px-3 text-lg font-semibold">{user.name}</p>
              {navLink("/account", t.common.account)}
              {user.role === "admin" && navLink("/admin", t.nav.admin)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <SheetClose
                nativeButton={false}
                render={<Link href="/login" className={buttonVariants({ className: "h-12" })} />}
              >
                {t.common.login}
              </SheetClose>
              <SheetClose
                nativeButton={false}
                render={
                  <Link
                    href="/register"
                    className={buttonVariants({
                      variant: "outline",
                      className: "h-12",
                    })}
                  />
                }
              >
                {t.common.register}
              </SheetClose>
            </div>
          )}

          <nav className="flex flex-col">{mainLinks.map((l) => navLink(l.href, l.label))}</nav>

          <section className="flex flex-col">
            <h2 className="author mx-3 mb-1 text-sm text-muted-foreground">{t.nav.categories}</h2>
            {categories.map((c) => navLink(`/c/${c.slug}`, c.name))}
          </section>

          <section className="flex flex-col">
            <h2 className="author mx-3 mb-1 text-sm text-muted-foreground">{t.nav.forMakers}</h2>
            {user?.role === "seller" ? navLink("/seller", t.nav.sellerDashboard) : navLink("/sell", t.nav.openShop)}
          </section>

          {user && (
            <form action={logoutAction}>
              <Button type="submit" variant="outline" className="h-12 w-full">
                {t.common.logout}
              </Button>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
