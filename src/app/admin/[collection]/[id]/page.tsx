import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import { DeleteButton } from "@/components/admin/delete-button";
import { ShownValue } from "@/components/admin/shown-value";
import { FormMessage } from "@/components/auth/form-parts";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/i18n/ka";
import { adminCollection } from "@/lib/admin/access";
import { getRecord } from "@/lib/admin/records";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: t.admin.details };

export default function RecordPage(props: PageProps<"/admin/[collection]/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
      <Body {...props} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: PageProps<"/admin/[collection]/[id]">) {
  const [{ collection, id }, sp] = await Promise.all([params, searchParams]);
  const c = await adminCollection(collection, `/admin/${collection}/${id}`);
  const record = await getRecord(c, id);
  if (!record) notFound();
  return (
    <div className="grid gap-6">
      <Link href={`/admin/${c.slug}`} className={buttonVariants({ variant: "outline", className: "w-fit" })}>
        <ArrowLeftIcon aria-hidden /> {t.admin.collections[c.slug]}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-section min-w-0 wrap-anywhere">{record.title}</h1>
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/${c.slug}/${id}/edit`} className={buttonVariants()}>
            <PencilIcon aria-hidden /> {t.admin.edit}
          </Link>
          <DeleteButton slug={c.slug} id={id} name={record.title} />
        </div>
      </div>
      {firstParam(sp.saved) && <FormMessage success={t.admin.saved} />}
      <Card>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-1 text-base sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-y-4">
            {record.shown.map((value) => (
              <div key={value.path} className="contents">
                <dt className="text-muted-foreground">{value.label}</dt>
                <dd className="mb-3 min-w-0 whitespace-pre-line wrap-anywhere sm:mb-0">
                  <ShownValue value={value} />
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
