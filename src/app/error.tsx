"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Shown when a page fails to render, e.g. while the database is unreachable. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="type-title text-olive-deep">გვერდი ვერ ჩაიტვირთა</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        სერვისი დროებით მიუწვდომელია. სცადე ცოტა ხანში.
      </p>
      <Button size="lg" onClick={() => retry()} className="mt-8">
        თავიდან ცდა
      </Button>
    </div>
  );
}
