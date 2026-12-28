"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n/ka";

const LINKS = [
  { href: "/admin", label: t.admin.dashboard },
  ...Object.entries(t.admin.collections).map(([slug, label]) => ({ href: `/admin/${slug}`, label })),
];

/** One scrolling row on phones, a column from lg up. Reads the URL, so render it inside <Suspense>. */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label={t.admin.navLabel}
      className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:thin] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
    >
      {LINKS.map(({ href, label }) => {
        const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "ghost", className: "lg:justify-start" })}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
