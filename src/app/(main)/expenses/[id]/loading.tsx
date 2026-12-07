import {
  DetailCardSkeleton,
  DetailHeaderSkeleton,
  SectionCardSkeleton,
  SkeletonGroup,
} from "@/components/skeletons";

export default function ExpenseDetailLoading() {
  return (
    <SkeletonGroup label="Loading expense details…" className="space-y-4">
      <DetailHeaderSkeleton />
      <DetailCardSkeleton fields={2} />
      <SectionCardSkeleton rows={3} />
    </SkeletonGroup>
  );
}
