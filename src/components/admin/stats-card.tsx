import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { t } from "@/i18n/ka";
import type { CollectionStats } from "@/lib/admin/types";
import { formatBytes } from "@/lib/admin/values";

export function StatsCard({ stats }: { stats: CollectionStats }) {
  const label = t.admin.collections[stats.slug as keyof typeof t.admin.collections];
  const href = `/admin/${stats.slug}`;
  const facts = [
    [t.admin.recent, stats.recent === null ? t.admin.none : `+${stats.recent}`],
    [t.admin.size, stats.bytes === null ? t.admin.none : formatBytes(stats.bytes)],
    [t.admin.indexes, stats.indexes ?? t.admin.none],
  ];
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2 className="text-xl">{label}</h2>
        </CardTitle>
        <p className="text-4xl font-semibold">{stats.total}</p>
      </CardHeader>
      <CardContent className="grid flex-1 content-start gap-5">
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          {facts.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="text-right tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {stats.groups.length > 0 && (
          <ul className="grid gap-3">
            {stats.groups.map((g) => (
              <li key={g.value} className="grid gap-1">
                <div className="flex justify-between gap-4">
                  <span>{g.label}</span>
                  <span className="tabular-nums">{g.count}</span>
                </div>
                <div aria-hidden className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-olive"
                    style={{ width: `${stats.total ? Math.min(100, (g.count / stats.total) * 100) : 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap gap-2">
          <Link href={href} className={buttonVariants({ variant: "outline" })}>
            {t.admin.openTable}
            <span className="sr-only">: {label}</span>
          </Link>
          <Link
            href={`${href}/new`}
            aria-label={`${t.admin.create}: ${label}`}
            title={t.admin.create}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <PlusIcon aria-hidden />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
