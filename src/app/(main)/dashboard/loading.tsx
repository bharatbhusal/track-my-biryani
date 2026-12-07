import {
  ChartSkeleton,
  FilterBarSkeleton,
  SectionCardSkeleton,
  SkeletonGroup,
  StatRowSkeleton,
  TableSkeleton,
} from "@/components/skeletons";

export default function DashboardLoading() {
  return (
    <SkeletonGroup label="Loading dashboard…" className="space-y-4 sm:space-y-6">
      <FilterBarSkeleton />
      <StatRowSkeleton count={7} />
      <SectionCardSkeleton>
        <ChartSkeleton />
      </SectionCardSkeleton>
      <TableSkeleton columns={6} />
    </SkeletonGroup>
  );
}
