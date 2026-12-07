import { CardRowSkeleton, PageHeaderSkeleton, SkeletonGroup } from "@/components/skeletons";

export default function BudgetsLoading() {
  return (
    <SkeletonGroup label="Loading budgets…" className="space-y-2">
      <PageHeaderSkeleton />
      <div className="space-y-1">
        <CardRowSkeleton />
        <CardRowSkeleton />
      </div>
      <div className="space-y-1">
        <CardRowSkeleton />
        <CardRowSkeleton />
      </div>
    </SkeletonGroup>
  );
}
