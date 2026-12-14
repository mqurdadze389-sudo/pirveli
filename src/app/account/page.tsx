import { Suspense } from "react";
import type { Metadata } from "next";
import { BadgeCheckIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { firstParam } from "@/lib/search-params";
import { ResendVerificationForm } from "@/components/auth/forms";
import { FormMessage } from "@/components/auth/form-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: t.account.title };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-semibold">{t.account.title}</h1>
      <Suspense fallback={<Skeleton className="mt-6 h-48 w-full max-w-2xl" />}>
        <AccountBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AccountBody({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const [user, sp] = await Promise.all([requireUser("/account"), searchParams]);
  const notice = firstParam(sp.welcome)
    ? t.account.welcome
    : firstParam(sp.reset)
      ? t.account.passwordReset
      : undefined;

  return (
    <div className="mt-6 grid max-w-2xl gap-6">
      {notice && <FormMessage success={notice} />}

      {!user.emailVerified && (
        <div className="grid gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p>{t.account.unverified}</p>
          <ResendVerificationForm />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.account.profile}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">{t.auth.name}</dt>
            <dd>{user.name}</dd>
            <dt className="text-muted-foreground">{t.auth.email}</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {user.email}
              {user.emailVerified && (
                <Badge variant="secondary">
                  <BadgeCheckIcon /> {t.account.verified}
                </Badge>
              )}
            </dd>
            <dt className="text-muted-foreground">{t.account.role}</dt>
            <dd>{t.account.roles[user.role]}</dd>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.account.orders}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{t.account.ordersSoon}</CardContent>
      </Card>

      <form action={logoutAction}>
        <Button type="submit" variant="outline">
          {t.common.logout}
        </Button>
      </form>
    </div>
  );
}
