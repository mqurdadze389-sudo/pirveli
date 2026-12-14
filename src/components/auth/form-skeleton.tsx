import { Skeleton } from "@/components/ui/skeleton";

export function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="grid gap-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="grid gap-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
