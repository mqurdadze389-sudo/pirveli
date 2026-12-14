"use client";

import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const links = [
  { href: "/", label: siteConfig.name },
  { href: "/search", label: t.nav.categories },
  { href: "/sell", label: t.nav.openShop },
  { href: "/login", label: t.common.login },
  { href: "/register", label: t.common.register },
];

export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label={t.common.menu} />
        }
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>{t.common.menu}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col px-4">
          {links.map((l) => (
            <SheetClose
              key={l.href}
              render={<Link href={l.href} className="rounded-md px-2 py-2.5 hover:bg-muted" />}
            >
              {l.label}
            </SheetClose>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
