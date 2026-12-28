import { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton } from "@/components/auth/form-skeleton";

/** Frame shared by the merchant forms: title, then the form in a card once its data arrives. */
export function SellerFormPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="type-title">{title}</h1>
        <Card className="mt-8">
          <CardContent>
            <Suspense fallback={<FormSkeleton fields={5} />}>{children}</Suspense>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
