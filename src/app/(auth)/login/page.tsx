import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/i18n/ka";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/forms";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: t.auth.loginTitle };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title={t.auth.loginTitle}
      description={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.noAccount}&nbsp;
          <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
            {t.auth.registerTitle}
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton fields={2} />}>
        {searchParams.then((sp) => (
          <LoginForm next={firstParam(sp.next)} />
        ))}
      </Suspense>
    </AuthCard>
  );
}
