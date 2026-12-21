"use client";

import Link from "next/link";
import { t } from "@/i18n/ka";
import { logoutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenuDropdown({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-lg" aria-label={t.common.account} className="rounded-full hover:bg-sand-deep" />
        }
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-olive text-sm font-bold text-sand-light">
          {initial}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-xl border border-border bg-card shadow-none ring-0">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account" />}>{t.common.account}</DropdownMenuItem>
        {/* Seller (/seller) and admin (/admin) links return in Phase 4, once those dashboards exist. */}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logoutAction()}>{t.common.logout}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
