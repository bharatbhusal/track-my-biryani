import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function CardRowSkeleton({
  lines = 2,
  leading = true,
  trailing = true,
  className,
}: {
  lines?: 1 | 2;
  leading?: boolean;
  trailing?: boolean;
  className?: string;
}) {
  return (
    <Card className={cn("flex items-center gap-3", className)}>
      {leading ? <Skeleton className="h-9 w-9 shrink-0 rounded-lg" /> : null}
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-2/5" />
        {lines === 2 ? <Skeleton className="h-3 w-1/4" /> : null}
      </div>
      {trailing ? <Skeleton className="h-5 w-16 shrink-0" /> : null}
    </Card>
  );
}

export function ListRowSkeleton({
  rows = 5,
  leading = false,
  bordered = true,
  className,
}: {
  rows?: number;
  leading?: boolean;
  bordered?: boolean;
  className?: string;
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={cn(
            "flex items-center gap-2 p-3",
            bordered && "rounded-md border border-[var(--color-border)]",
            className,
          )}
        >
          {leading ? <Skeleton className="h-10 w-10 shrink-0 rounded-lg" /> : null}
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-5 w-16 shrink-0" />
        </div>
      ))}
    </>
  );
}
