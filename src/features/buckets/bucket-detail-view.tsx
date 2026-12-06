"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterBar, sortForVariant } from "@/components/filters";
import { CashFlowChart } from "@/components/charts/cash-flow-chart";
import { ChartSkeleton } from "@/components/charts/chart-skeleton";
import { ExpenseTable } from "@/features/expenses/components/expense-table";
import { BucketCard } from "@/features/buckets/components/bucket-card";
import { useAppSelector } from "@/store/hooks";
import { useGetBucketStatsQuery } from "@/lib/api/buckets";
import { useGetChartDataQuery, useSearchExpensesQuery } from "@/lib/api/expenses";
import { expenseCriteriaForVariant } from "@/lib/filters";
import type { ExpenseFilterCriteria } from "@/constants/types/search.types";
import type { BucketSummary } from "@/constants/types/bucket.types";

export function BucketDetailView({ id }: { id: string }) {
  const router = useRouter();
  const [page, setPage] = useState(1);

  const sortCriteria = useAppSelector((s) => s.filters.bucket.sortCriteria);
  const filterCriteria = useAppSelector((s) => s.filters.bucket.filterCriteria);
  const { data: currentBucket, error: bucketError } = useGetBucketStatsQuery({
    id,
    filterCriteria,
  });

  const scopedCriteria = useMemo(() => {
    const base = expenseCriteriaForVariant(
      "bucket",
      filterCriteria as unknown as ExpenseFilterCriteria,
    ) as unknown as Record<string, unknown>;
    return {
      ...base,
      bucket: { preset: "MULTIPLE", ids: [id] },
    } as unknown as typeof filterCriteria;
  }, [filterCriteria, id]);

  const effectiveSort = useMemo(() => sortForVariant("bucket", sortCriteria), [sortCriteria]);

  useEffect(() => {
    if (bucketError) router.replace("/unauthorized?type=bucket");
  }, [bucketError, router]);

  const { data: chartData, isLoading: chartLoading } = useGetChartDataQuery(
    scopedCriteria as unknown as ExpenseFilterCriteria,
  );
  const { data: expenseResult, isLoading: expensesLoading } = useSearchExpensesQuery({
    filterCriteria: scopedCriteria as unknown as ExpenseFilterCriteria,
    sortCriteria: effectiveSort,
    pagination: { page, pageSize: 20 },
  });

  const expenses = expenseResult?.items ?? [];
  const expensesTotalPages = expenseResult?.totalPages ?? 0;

  const bucketSummary = useMemo((): BucketSummary | null => {
    if (!currentBucket) return null;
    return {
      _id: currentBucket._id,
      name: currentBucket.name,
      icon: currentBucket.icon,
      ownerId: currentBucket.ownerId,
      ownerName: currentBucket.ownerName,
      isPersonal: currentBucket.isPersonal,
      memberCount: currentBucket.memberCount,
      totalAmount: currentBucket.totalAmount,
      expenseCount: currentBucket.expenseCount,
      createdAt: currentBucket.createdAt,
      role: currentBucket.role ?? "member",
      status: currentBucket.status ?? "accepted",
    };
  }, [currentBucket]);

  const chartColorMap = useMemo(
    () => new Map(Object.entries(chartData?.categoryColors ?? {})),
    [chartData],
  );

  if (!currentBucket) {
    return (
      <div className="space-y-4 overflow-x-hidden">
        <Skeleton className="h-10 w-52" />
        <Card>
          <div className="flex justify-between mb-4">
            <Skeleton className="h-6 w-48" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-9 rounded" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[...Array(4)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-16 mb-1" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <Skeleton className="h-4 w-32 mb-3" />
          <ChartSkeleton />
        </Card>
        <Card>
          <Skeleton className="h-4 w-32 mb-3" />
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <FilterBar variant="bucket" />
      {bucketSummary && (
        <BucketCard
          bucket={bucketSummary}
          onDelete={() => router.replace("/buckets")}
          onLeave={() => router.replace("/buckets")}
        />
      )}
      <CashFlowChart
        title="Trend"
        stackedSeries={chartData?.series ?? []}
        categoryColorMap={chartColorMap}
        isLoading={chartLoading}
      />

      <ExpenseTable
        items={expenses}
        isLoading={expensesLoading}
        emptyMessage="No expenses in this bucket"
        page={page}
        totalPages={expensesTotalPages}
        onPageChange={setPage}
        isSection={effectiveSort.field === "paidAt"}
      />
    </div>
  );
}
