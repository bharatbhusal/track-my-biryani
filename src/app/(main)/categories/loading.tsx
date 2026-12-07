import {
  CardRowSkeleton,
  FilterBarSkeleton,
  PageHeaderSkeleton,
  SkeletonGroup,
  StatRowSkeleton,
} from "@/components/skeletons";

export default function CategoriesLoading() {
  return (
    <SkeletonGroup label="Loading categories…" className="flex flex-col gap-2">
      <PageHeaderSkeleton />
      <FilterBarSkeleton />
      <StatRowSkeleton count={6} />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <CardRowSkeleton key={index} />
        ))}
      </div>
    </SkeletonGroup>
  );
}
