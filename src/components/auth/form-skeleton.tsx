import { Skeleton } from "@/components/ui/skeleton";

export function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="grid gap-5">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="grid gap-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ))}
      <Skeleton className="h-14 w-full rounded-full" />
    </div>
  );
}
