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

export const metadata: Metadata = { title: t.admin.edit };

export default function EditRecordPage({ params }: PageProps<"/admin/[collection]/[id]/edit">) {
  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="type-section">{t.admin.edit}</h1>
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: Pick<PageProps<"/admin/[collection]/[id]/edit">, "params">) {
  const { collection, id } = await params;
  const c = await adminCollection(collection, `/admin/${collection}/${id}/edit`);
  const form = await getForm(c, id);
  if (!form) notFound();
  return (
    <>
      <Link
        href={`/admin/${c.slug}/${id}`}
        className={buttonVariants({ variant: "outline", className: "h-auto min-h-11 w-fit max-w-full py-2 whitespace-normal wrap-anywhere" })}
      >
        <ArrowLeftIcon aria-hidden /> {form.title}
      </Link>
      <Card>
        <CardContent>
          {/* Keyed by version, so reopening a record that changed starts from its current values. */}
          <RecordForm key={`${id}:${form.version}`} slug={c.slug} id={id} version={form.version} fields={form.fields} />
        </CardContent>
      </Card>
    </>
  );
}
