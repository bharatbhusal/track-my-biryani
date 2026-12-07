import { CardRowSkeleton, SectionCardSkeleton, SkeletonGroup } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function BucketInviteLoading() {
  return (
    <SkeletonGroup label="Loading bucket invitation…" className="mx-auto max-w-lg space-y-4 p-4">
      <CardRowSkeleton />
      <SectionCardSkeleton rows={4} />
      <Skeleton className="h-10 w-full" />
    </SkeletonGroup>
  );
}
