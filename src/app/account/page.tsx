import { Suspense } from "react";
import type { Metadata } from "next";
import { BadgeCheckIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { firstParam } from "@/lib/search-params";
import { ResendVerificationForm } from "@/components/auth/forms";
import { FormMessage } from "@/components/auth/form-parts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: t.account.title };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <div className="container-page py-10">
      <h1 className="type-title">{t.account.title}</h1>
      <Suspense fallback={<Skeleton className="mt-8 h-64 w-full max-w-3xl rounded-3xl" />}>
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
    <div className="mt-8 grid max-w-3xl gap-6">
      {notice && <FormMessage success={notice} />}

      {!user.emailVerified && (
        <Alert role="status">
          <AlertDescription className="grid gap-4 text-foreground">
            {t.account.unverified}
            <ResendVerificationForm />
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.account.profile}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-3 gap-y-1 text-base sm:grid-cols-[12rem_1fr] sm:gap-y-4">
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
        <CardContent className="text-base text-muted-foreground">{t.account.ordersSoon}</CardContent>
      </Card>

      <form action={logoutAction}>
        <Button type="submit" variant="outline" size="lg">
          {t.common.logout}
        </Button>
      </form>
    </div>
  );
}
