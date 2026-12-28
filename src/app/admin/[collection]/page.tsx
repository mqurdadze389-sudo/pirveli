import { Suspense } from "react";
import Link from "next/link";
import { EyeIcon, PencilIcon, PlusIcon } from "lucide-react";
import { DeleteButton } from "@/components/admin/delete-button";
import { FilterBar } from "@/components/admin/filter-bar";
import { Pager } from "@/components/admin/pager";
import { ShownValue } from "@/components/admin/shown-value";
import { FormMessage } from "@/components/auth/form-parts";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { t } from "@/i18n/ka";
import { adminCollection } from "@/lib/admin/access";
import { filterFields, listRecords } from "@/lib/admin/records";
import { firstParam } from "@/lib/search-params";

export default function CollectionPage({ params, searchParams }: PageProps<"/admin/[collection]">) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-6">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-48 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      }
    >
      <CollectionBody params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionBody({ params, searchParams }: PageProps<"/admin/[collection]">) {
  const { collection } = await params;
  const basePath = `/admin/${collection}`;
  const c = await adminCollection(collection, basePath);
  const sp = await searchParams;
  const [fields, list] = await Promise.all([filterFields(c), listRecords(c, sp)]);

  // The filters in use, as plain strings: what the inputs show and the pager keeps.
  const deleted = firstParam(sp.deleted);
  const active: Record<string, string> = {};
  for (const [name, value] of Object.entries(sp)) {
    const text = firstParam(value);
    if (text && name !== "page" && name !== "deleted") active[name] = text;
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-section">{t.admin.collections[c.slug]}</h1>
          <p className="mt-1 text-muted-foreground tabular-nums">{t.admin.records(list.total)}</p>
        </div>
        <Link href={`${basePath}/new`} className={buttonVariants({ size: "lg" })}>
          <PlusIcon aria-hidden /> {t.admin.create}
        </Link>
      </div>

      {deleted && <FormMessage success={t.admin.deleted} />}

      <FilterBar
        key={new URLSearchParams(active).toString()}
        basePath={basePath}
        fields={fields}
        params={active}
        searchable={c.search.length > 0}
      />

      <Card className="py-0">
        {list.rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{t.admin.empty}</EmptyTitle>
              <EmptyDescription>{t.admin.emptyHint}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {list.rows[0].cells.map((cell) => (
                  <TableHead key={cell.path}>{cell.label}</TableHead>
                ))}
                <TableHead className="text-right">{t.admin.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.rows.map((row) => (
                <TableRow key={row.id}>
                  {row.cells.map((cell) => (
                    <TableCell key={cell.path} className="max-w-72 truncate">
                      <ShownValue value={cell} />
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`${basePath}/${row.id}`}
                        aria-label={`${t.admin.view}: ${row.title}`}
                        title={t.admin.view}
                        className={buttonVariants({ variant: "ghost", size: "icon" })}
                      >
                        <EyeIcon aria-hidden />
                      </Link>
                      <Link
                        href={`${basePath}/${row.id}/edit`}
                        aria-label={`${t.admin.edit}: ${row.title}`}
                        title={t.admin.edit}
                        className={buttonVariants({ variant: "ghost", size: "icon" })}
                      >
                        <PencilIcon aria-hidden />
                      </Link>
                      <DeleteButton slug={c.slug} id={row.id} name={row.title} iconOnly />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Pager basePath={basePath} params={active} page={list.page} pages={list.pages} />
    </div>
  );
}
