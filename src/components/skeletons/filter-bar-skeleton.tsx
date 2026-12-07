import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function FilterBarSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Skeleton className="h-9 w-9 shrink-0" />
      <Skeleton className="h-9 w-28" />
      <Skeleton className="h-9 w-24" />
    </div>
  );
}
