import { Skeleton } from "@/components/ui/skeleton";

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-square w-full rounded-2xl bg-sand-deep" />
          <div className="mt-3">
            <Skeleton className="h-3 w-1/2 rounded-2xl bg-sand-deep" />
            <Skeleton className="mt-1.5 h-4 w-3/4 rounded-2xl bg-sand-deep" />
            <Skeleton className="mt-1.5 h-4 w-1/3 rounded-2xl bg-sand-deep" />
          </div>
        </div>
      ))}
    </div>
  );
}
