import {
  ChartSkeleton,
  DetailCardSkeleton,
  DetailHeaderSkeleton,
  SectionCardSkeleton,
  SkeletonGroup,
  TableSkeleton,
} from "@/components/skeletons";

export default function BucketDetailLoading() {
  return (
    <SkeletonGroup label="Loading bucket details…" className="space-y-4">
      <DetailHeaderSkeleton />
      <DetailCardSkeleton />
      <SectionCardSkeleton>
        <ChartSkeleton />
      </SectionCardSkeleton>
      <TableSkeleton columns={6} rows={3} />
    </SkeletonGroup>
  );
}
