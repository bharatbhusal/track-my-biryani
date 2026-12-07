import { AvatarSkeleton, CardRowSkeleton, SkeletonGroup } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function MoreLoading() {
  return (
    <SkeletonGroup label="Loading settings…" className="space-y-2">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-40" />
        <AvatarSkeleton size="h-9 w-9" />
      </div>
      <CardRowSkeleton />
      <CardRowSkeleton />
      <CardRowSkeleton />
      <CardRowSkeleton />
    </SkeletonGroup>
  );
}
