import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/i18n/ka";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: t.auth.forgotTitle };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title={t.auth.forgotTitle}
      description={t.auth.forgotSubtitle}
      footer={
        <Link href="/login" className="hover:text-foreground">
          {t.auth.backToLogin}
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
