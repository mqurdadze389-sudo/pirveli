import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { t } from "@/i18n/ka";

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s · ${siteConfig.name}` },
};

/** Only the frame. Each page checks the admin role itself, because a layout does not run again on navigation. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
      <Suspense fallback={<Skeleton className="h-12 rounded-3xl lg:h-160" />}>
        <AdminNav />
      </Suspense>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
