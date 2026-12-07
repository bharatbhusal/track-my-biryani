import {
  CardRowSkeleton,
  PageHeaderSkeleton,
  SectionCardSkeleton,
  SkeletonGroup,
} from "@/components/skeletons";

export default function ProfileLoading() {
  return (
    <SkeletonGroup label="Loading profile…" className="space-y-4">
      <PageHeaderSkeleton />
      <CardRowSkeleton leading={false} />
      <SectionCardSkeleton rows={2} />
      <SectionCardSkeleton rows={2} />
    </SkeletonGroup>
  );
}
