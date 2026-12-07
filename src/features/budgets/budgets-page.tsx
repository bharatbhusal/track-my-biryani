"use client";

import { useState } from "react";
import { FiPlus } from "react-icons/fi";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EmojiBadge } from "@/components/ui/emoji-badge";
import { CardRowSkeleton, PageHeaderSkeleton, SkeletonGroup } from "@/components/skeletons";
import { useListBudgetsQuery } from "@/lib/api/budgets";
import { BudgetCard } from "@/features/budgets/components/budget-card";
import { AddBudgetDialog } from "@/features/budgets/budget-form";

export function BudgetsPage() {
  const { data: groups = [], isLoading: loading } = useListBudgetsQuery();
  const [open, setOpen] = useState(false);

  if (loading && groups.length === 0) {
    return (
      <SkeletonGroup label="Loading budgets" className="space-y-2">
        <PageHeaderSkeleton />
        <CardRowSkeleton />
        <CardRowSkeleton />
      </SkeletonGroup>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Budgets</h1>
        <Button size="sm" onClick={() => setOpen(true)}>
          <FiPlus className="mr-1.5" /> New Budget
        </Button>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="No budgets yet"
          description="Create one per bucket or category — weekly, monthly or yearly."
        />
      ) : (
        groups.map((group) => (
          <div key={group.bucketId} className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <EmojiBadge emoji={group.bucketIcon} color="var(--color-surface-muted)" />
                <h2 className="truncate text-sm font-semibold" title={group.bucketName}>
                  {group.bucketName}
                </h2>
              </div>
              <span className="text-xs text-[var(--color-muted)]">
                {group.budgets.length} budget(s)
              </span>
            </div>
            {group.budgets.map((b) => (
              <BudgetCard key={b._id} budget={b} />
            ))}
          </div>
        ))
      )}

      <AddBudgetDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
