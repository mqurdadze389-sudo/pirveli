import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { t } from "@/i18n/ka";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: t.auth.verifyOkTitle };

/** Result page for /api/auth/verify-email (which does the actual verification). */
export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <div className="container-page flex justify-center py-16 sm:py-24">
      <Suspense fallback={<Skeleton className="h-40 w-full max-w-md" />}>
        {searchParams.then((sp) => (
          <Result ok={firstParam(sp.status) === "ok"} />
        ))}
      </Suspense>
    </div>
  );
}

function Result({ ok }: { ok: boolean }) {
  const Icon = ok ? CircleCheckIcon : CircleAlertIcon;
  return (
    <div className="w-full max-w-md text-center">
      <Icon className={`mx-auto size-10 ${ok ? "text-emerald-600" : "text-destructive"}`} />
      <h1 className="mt-4 text-xl font-semibold">{ok ? t.auth.verifyOkTitle : t.auth.verifyFailTitle}</h1>
      <p className="mt-2 text-muted-foreground">{ok ? t.auth.verifyOkText : t.auth.verifyFailText}</p>
      <Link href="/account" className={buttonVariants({ className: "mt-6" })}>
        {t.auth.goToAccount}
      </Link>
    </div>
  );
}
