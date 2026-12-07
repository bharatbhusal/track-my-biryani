import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ponytail: the one skeleton pattern for every chart.
export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-64 w-full items-end justify-around sm:h-[280px]", className)}>
      {[60, 80, 45, 90, 55, 70, 85].map((h, i) => (
        <div key={i} className="w-4" style={{ height: `${h}%` }}>
          <Skeleton className="h-full w-full rounded-sm" />
        </div>
      ))}
    </div>
  );
}
