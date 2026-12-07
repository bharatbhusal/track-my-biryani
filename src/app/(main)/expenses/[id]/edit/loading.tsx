import { ExpenseFormSkeleton, SkeletonGroup } from "@/components/skeletons";

export default function ExpenseEditLoading() {
  return (
    <SkeletonGroup label="Loading expense form…">
      <ExpenseFormSkeleton />
    </SkeletonGroup>
  );
}
