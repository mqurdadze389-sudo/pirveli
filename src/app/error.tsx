"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

/** Shown when a page fails to render, e.g. while the database is unreachable. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="font-display text-3xl text-olive-deep">გვერდი ვერ ჩაიტვირთა</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        სერვისი დროებით მიუწვდომელია. სცადე ცოტა ხანში.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-8 inline-flex min-h-11 items-center rounded-full bg-olive-deep px-6 font-medium text-sand-light transition-colors hover:bg-olive"
      >
        თავიდან ცდა
      </button>
    </div>
  );
}
