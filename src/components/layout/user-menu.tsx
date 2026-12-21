import Link from "next/link";
import { UserIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { getSessionClaims } from "@/lib/auth/session";
import { buttonVariants } from "@/components/ui/button";
import { UserMenuDropdown } from "./user-menu-dropdown";

/** Header account control. Reads the access token only (no DB), so it's cheap on every page. */
export async function UserMenu() {
  const claims = await getSessionClaims();
  if (!claims) {
    return (
      <Link
        href="/login"
        aria-label={t.common.login}
        className={buttonVariants({ variant: "ghost", size: "icon-lg", className: "rounded-full text-foreground hover:bg-sand-deep" })}
      >
        <UserIcon className="size-5" />
      </Link>
    );
  }
  return <UserMenuDropdown name={claims.name} />;
}

export function UserMenuFallback() {
  return <span className="inline-block size-9" aria-hidden />;
}
