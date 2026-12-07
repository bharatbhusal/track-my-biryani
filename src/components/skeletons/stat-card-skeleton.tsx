import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={cn("min-w-[140px] flex-1", className)}>
      <Skeleton className="mb-2 h-3 w-16" />
      <Skeleton className="h-5 w-20" />
    </Card>
  );
}

export function StatRowSkeleton({ count = 7, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {Array.from({ length: count }, (_, index) => (
        <StatCardSkeleton key={index} />
      ))}
    </div>
  );
}
