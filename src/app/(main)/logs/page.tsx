"use client";

import { useMemo } from "react";

import { FilterBar } from "@/components/filters";
import { sortForVariant } from "@/components/filters/variants";
import { LogsTable } from "@/features/logs/logs-table";
import type { SortField } from "@/features/logs/logs-table";
import { useSearchLogsQuery } from "@/lib/api/audit";
import { auditCriteria } from "@/lib/filters";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setPage, setSort } from "@/store/slices/filtersSlice";

export default function LogsPage() {
  const dispatch = useAppDispatch();
  const { filterCriteria, sortCriteria, pagination } = useAppSelector((s) => s.filters.logs);

  const effectiveSort = useMemo(() => sortForVariant("logs", sortCriteria), [sortCriteria]);

  const { data, isFetching, isError } = useSearchLogsQuery({
    filterCriteria: auditCriteria(filterCriteria, "logs"),
    sortCriteria: effectiveSort,
    pagination,
  });

  const handleSort = (field: SortField) => {
    dispatch(
      setSort({
        variant: "logs",
        field,
        direction:
          effectiveSort.field === field && effectiveSort.direction === "DESC" ? "ASC" : "DESC",
      }),
    );
  };

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-base font-semibold tracking-tight">Activity Logs</h3>
      </div>
      {isError && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--color-danger)] px-3 py-2 text-xs"
        >
          Failed to load logs
        </p>
      )}
      <FilterBar variant="logs" />
      <LogsTable
        items={items}
        isLoading={isFetching}
        sortBy={effectiveSort.field as SortField}
        order={effectiveSort.direction === "ASC" ? "asc" : "desc"}
        onSort={handleSort}
        page={pagination.page}
        totalPages={totalPages}
        onPageChange={(p) => dispatch(setPage({ variant: "logs", page: p }))}
      />
    </div>
  );
}
