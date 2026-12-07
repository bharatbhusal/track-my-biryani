import {
  CardRowSkeleton,
  FilterBarSkeleton,
  SectionCardSkeleton,
  SkeletonGroup,
} from "@/components/skeletons";

export default function BucketsLoading() {
  return (
    <SkeletonGroup label="Loading buckets…" className="space-y-2">
      <FilterBarSkeleton />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <CardRowSkeleton key={index} />
        ))}
      </div>
      <SectionCardSkeleton rows={2} />
      <SectionCardSkeleton rows={2} />
    </SkeletonGroup>
  );
}
