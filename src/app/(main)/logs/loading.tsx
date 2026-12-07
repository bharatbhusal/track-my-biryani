import {
  FilterBarSkeleton,
  PageHeaderSkeleton,
  SkeletonGroup,
  TableSkeleton,
} from "@/components/skeletons";

export default function LogsLoading() {
  return (
    <SkeletonGroup label="Loading activity logs…" className="space-y-2">
      <PageHeaderSkeleton />
      <FilterBarSkeleton />
      <TableSkeleton columns={5} />
    </SkeletonGroup>
  );
}
