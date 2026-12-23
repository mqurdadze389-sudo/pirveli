import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PRODUCT_GRID } from "./product-grid";

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={PRODUCT_GRID}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} size="sm" className="gap-0 py-0">
          <Skeleton className="aspect-square w-full rounded-none" />
          <CardContent className="grid gap-2.5 py-5">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
