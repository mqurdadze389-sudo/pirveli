import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { RecordForm } from "@/components/admin/record-form";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { t } from "@/i18n/ka";
import { adminCollection } from "@/lib/admin/access";
import { getForm } from "@/lib/admin/records";

export const metadata: Metadata = { title: t.admin.newRecord };

export default function NewRecordPage({ params }: PageProps<"/admin/[collection]/new">) {
  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="type-section">{t.admin.newRecord}</h1>
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: Pick<PageProps<"/admin/[collection]/new">, "params">) {
  const { collection } = await params;
  const c = await adminCollection(collection, `/admin/${collection}/new`);
  const form = await getForm(c, null);
  if (!form) notFound();
  return (
    <>
      <Link href={`/admin/${c.slug}`} className={buttonVariants({ variant: "outline", className: "w-fit" })}>
        <ArrowLeftIcon aria-hidden /> {t.admin.collections[c.slug]}
      </Link>
      <Card>
        <CardContent>
          <RecordForm slug={c.slug} id={null} version={form.version} fields={form.fields} />
        </CardContent>
      </Card>
    </>
  );
}
