import { Suspense } from "react";
import { StatsCard } from "@/components/admin/stats-card";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/i18n/ka";
import { collectionStats } from "@/lib/admin/records";
import { requireRole } from "@/lib/auth/session";

const GRID = "mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

export default function AdminPage() {
  return (
    <>
      <h1 className="type-title">{t.admin.title}</h1>
      <Suspense
        fallback={
          <div className={GRID}>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-80 rounded-3xl" />
            ))}
          </div>
        }
      >
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  await requireRole(["admin"], "/admin");
  const stats = await collectionStats();
  return (
    <ul className={GRID}>
      {stats.map((s) => (
        <li key={s.slug} className="grid">
          <StatsCard stats={s} />
        </li>
      ))}
    </ul>
  );
}
