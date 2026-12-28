"use client";

import Link from "next/link";
import { t } from "@/i18n/ka";
import { logoutAction } from "@/lib/auth/actions";
import type { UserRole } from "@/models/User";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
          <Button variant="ghost" size="icon-lg" aria-label={t.common.account} />
        }
      >
        <Avatar>
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate text-sm">{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account" />}>{t.common.account}</DropdownMenuItem>
        {role === "admin" && <DropdownMenuItem render={<Link href="/admin" />}>{t.nav.admin}</DropdownMenuItem>}
        {role === "seller" && <DropdownMenuItem render={<Link href="/seller" />}>{t.nav.sellerDashboard}</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logoutAction()}>{t.common.logout}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
