import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function FieldSkeleton({ labelWidth = "w-16" }: { labelWidth?: string }) {
  return (
    <div className="space-y-2">
      <Skeleton className={cn("h-4", labelWidth)} />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export function FormSkeleton({
  fields = 3,
  withActions = true,
  actionWidth = "w-32",
}: {
  fields?: number;
  withActions?: boolean;
  actionWidth?: string;
}) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }, (_, index) => (
        <FieldSkeleton key={index} />
      ))}
      {withActions ? <Skeleton className={cn("h-10", actionWidth)} /> : null}
    </div>
  );
}
