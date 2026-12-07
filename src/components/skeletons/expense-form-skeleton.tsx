import { Skeleton } from "@/components/ui/skeleton";

export function ExpenseFormSkeleton() {
  return (
    <div className="h-full flex flex-col justify-between">
      <div className="flex flex-col items-center gap-6 px-4 pt-8">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-30 w-full" />
      </div>
      <div className="space-y-3 px-4">
        <div className="space-y-3 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10" />
          </div>
          <Skeleton className="h-10 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-12 flex-1" />
            <Skeleton className="h-12 flex-1" />
          </div>
        </div>
      </div>
    </div>
  );
}
