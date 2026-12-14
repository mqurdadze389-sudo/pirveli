"use client";

import Link from "next/link";
import { t } from "@/i18n/ka";
import { logoutAction } from "@/lib/auth/actions";
import type { UserRole } from "@/models/User";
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

export function UserMenuDropdown({ name, role }: { name: string; role: UserRole }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-lg" aria-label={t.common.account} className="rounded-full" />
        }
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
          {initial}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account" />}>{t.common.account}</DropdownMenuItem>
        {(role === "seller" || role === "admin") && (
          <DropdownMenuItem render={<Link href="/seller" />}>{t.nav.sellerDashboard}</DropdownMenuItem>
        )}
        {role === "admin" && (
          <DropdownMenuItem render={<Link href="/admin" />}>{t.nav.admin}</DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logoutAction()}>{t.common.logout}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
