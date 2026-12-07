import { ExpenseFormSkeleton, SkeletonGroup } from "@/components/skeletons";

export default function ExpensesLoading() {
  return (
    <SkeletonGroup label="Loading expense form…" className="h-full">
      <ExpenseFormSkeleton />
    </SkeletonGroup>
  );
}
