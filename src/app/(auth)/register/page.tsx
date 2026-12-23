import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/i18n/ka";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/forms";
import { GoogleButton } from "@/components/auth/google-button";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: t.auth.registerTitle };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthCard
      title={t.auth.registerTitle}
      description={t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.haveAccount}&nbsp;
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            {t.auth.loginTitle}
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton fields={4} />}>
        {searchParams.then((sp) => (
          <>
            <GoogleButton next={firstParam(sp.next)} />
            <RegisterForm next={firstParam(sp.next)} />
          </>
        ))}
      </Suspense>
    </AuthCard>
  );
}
