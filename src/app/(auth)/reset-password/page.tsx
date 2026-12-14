import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/i18n/ka";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/forms";
import { FormMessage } from "@/components/auth/form-parts";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { connectDB, isDbConfigured } from "@/lib/db";
import { isOneTimeTokenValid } from "@/lib/auth/one-time-tokens";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: t.auth.resetTitle };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard title={t.auth.resetTitle} description={t.auth.resetSubtitle}>
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <ResetBody tokenPromise={searchParams.then((sp) => firstParam(sp.token))} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetBody({ tokenPromise }: { tokenPromise: Promise<string | undefined> }) {
  const token = await tokenPromise;
  let valid = false;
  if (token && isDbConfigured()) {
    await connectDB();
    valid = await isOneTimeTokenValid(token, "reset_password");
  }

  if (!token || !valid) {
    return (
      <div className="grid gap-4">
        <FormMessage error={t.auth.resetInvalid} />
        <Link href="/forgot-password" className={buttonVariants({ variant: "outline" })}>
          {t.auth.requestNewLink}
        </Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}
