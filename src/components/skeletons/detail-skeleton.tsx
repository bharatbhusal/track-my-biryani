import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function DetailHeaderSkeleton({
  withActions = true,
  className,
}: {
  withActions?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <Skeleton className="h-10 w-52" />
      {withActions ? (
        <div className="flex gap-2">
          <Skeleton className="h-9 w-9 rounded-md" />
          <Skeleton className="h-9 w-9 rounded-md" />
        </div>
      ) : null}
    </div>
  );
}

export function DetailCardSkeleton({
  fields = 4,
  actions = true,
  className,
}: {
  fields?: number;
  actions?: boolean;
  className?: string;
}) {
  return (
    <Card className={cn(className)}>
      <div className="flex justify-between mb-4">
        <Skeleton className="h-6 w-48" />
        {actions ? (
          <div className="flex gap-2">
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index}>
            <Skeleton className="h-4 w-16 mb-1" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>
    </Card>
  );
}

export function SectionCardSkeleton({
  heading = true,
  rows = 3,
  children,
  className,
}: {
  heading?: boolean;
  rows?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn(className)}>
      {heading ? <Skeleton className="mb-3 h-4 w-32" /> : null}
      {children ?? (
        <div className="space-y-2">
          {Array.from({ length: rows }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      )}
    </Card>
  );
}
