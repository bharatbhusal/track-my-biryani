import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function PageHeaderSkeleton({
  withAction = true,
  className,
}: {
  withAction?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <Skeleton className="h-7 w-36" />
      {withAction ? <Skeleton className="h-8 w-28" /> : null}
    </div>
  );
}
