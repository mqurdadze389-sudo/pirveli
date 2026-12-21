"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/lib/auth/actions";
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

const menuButtonClass = "size-11 rounded-full text-foreground hover:bg-sand-deep lg:hidden";

export function MobileNavFallback() {
  return (
    <Button variant="ghost" size="icon-lg" className={menuButtonClass} aria-label={t.common.menu} disabled>
      <MenuIcon className="size-5" />
    </Button>
  );
}

export function MobileNav({
  categories,
  user,
}: {
  categories: NavCategory[];
  user: { name: string } | null;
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
              "flex min-h-11 items-center rounded-lg px-2 hover:bg-sand-deep",
              active && "bg-sand-deep font-bold text-olive",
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
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto border-r border-border bg-sand-light shadow-none">
        <SheetHeader>
          <SheetTitle>{t.common.menu}</SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          {user ? (
            <div className="flex flex-col">
              <p className="truncate px-2 font-medium">{user.name}</p>
              {navLink("/account", t.common.account)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <SheetClose
                nativeButton={false}
                render={<Link href="/login" className={buttonVariants({ className: "h-11 rounded-full bg-olive text-sand-light hover:bg-olive-deep" })} />}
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
                      className: "h-11 rounded-full border border-border! bg-card hover:bg-sand-deep",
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
            <h2 className="author mx-2 mb-1 text-xs text-muted-foreground">{t.nav.categories}</h2>
            {categories.map((c) => navLink(`/c/${c.slug}`, c.name))}
          </section>

          <section className="flex flex-col">
            <h2 className="author mx-2 mb-1 text-xs text-muted-foreground">{t.nav.forMakers}</h2>
            {navLink("/sell", t.nav.openShop)}
          </section>

          {user && (
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex min-h-11 w-full items-center rounded-lg px-2 text-left hover:bg-sand-deep"
              >
                {t.common.logout}
              </button>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
