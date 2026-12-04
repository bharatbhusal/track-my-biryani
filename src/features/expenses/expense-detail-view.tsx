"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/modals/dialog";
import GoogleMap from "@/components/maps/google-map";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { shallowEqual } from "react-redux";
import { toIsoBounds } from "@/lib/date-range";
import { expensesApi } from "@/lib/api/expenses";
import { scopedExpenseRequest } from "@/lib/filters";
import { personalBucketId } from "@/lib/filters";
import { shareLink } from "@/lib/share";
import { fetchExpenseDetail, deleteExpense } from "@/store/slices/expenseSlice";
import { fetchAllBuckets } from "@/store/slices/bucketSlice";
import { ExpenseTable } from "./components/expense-table";
import { EmojiBadge } from "@/components/ui/emoji-badge";
import { formatCurrency } from "@/lib/format";
import { formatRelativeToNow, formatTimeAfter } from "@/lib/datetime";
import { FiTrash2, FiEdit3, FiShare2 } from "react-icons/fi";
import type { ExpenseItem, ExpenseEdit } from "@/constants/types/expense.types";

type ExpenseDetailViewProps = {
  id: string;
};

export function ExpenseDetailView({ id }: ExpenseDetailViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [recentPage, setRecentPage] = useState(1);

  const expense = useAppSelector((s) => s.expenses.currentExpense, shallowEqual);

  const expensesLoading = useAppSelector((s) => s.expenses.loading);
  const [recent, setRecent] = useState<{
    items: ExpenseItem[];
    totalPages: number;
    loading: boolean;
  }>({ items: [], totalPages: 0, loading: true });
  const localRange = useAppSelector((s) => s.ui.dateRange);
  const buckets = useAppSelector((s) => s.buckets.allBuckets);
  const currency = useAppSelector((s) => s.ui.currency);

  const isPersonalBucket = String(expense?.bucketId ?? "") === personalBucketId(buckets);

  useEffect(() => {
    dispatch(fetchExpenseDetail(id))
      .unwrap()
      .catch(() => router.replace("/unauthorized?type=expense"));
  }, [dispatch, id, router]);

  useEffect(() => {
    if (buckets.length === 0) {
      dispatch(fetchAllBuckets());
    }
  }, [dispatch, buckets.length]);

  const recentBounds = useMemo(() => toIsoBounds(localRange), [localRange]);

  useEffect(() => {
    if (!expense?.categoryId) return;
    const bounds = recentBounds;
    let cancelled = false;
    expensesApi
      .searchExpenses(
        scopedExpenseRequest({
          bucketId: expense.bucketId ?? undefined,
          categoryId: expense.categoryId,
          page: recentPage,
          from: bounds.from,
          to: bounds.to,
        }),
      )
      .then((res) => {
        if (cancelled) return;
        if (res.items.length === 0 && recentPage > 1) {
          setRecentPage(1);
          return;
        }
        setRecent({
          items: res.items,
          totalPages: res.totalPages,
          loading: false,
        });
      })
      .catch(() => {
        if (!cancelled)
          setRecent({
            items: [],
            totalPages: 0,
            loading: false,
          });
      });
    return () => {
      cancelled = true;
    };
  }, [expense?.categoryId, expense?.bucketId, recentPage, recentBounds]);

  if (expensesLoading && !expense) {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-8 sm:py-12 space-y-6">
        <div className="h-10 w-48 bg-[var(--color-surface-muted)] rounded-lg" />
        <div className="space-y-3">
          <div className="h-5 w-24 bg-[var(--color-surface-muted)] rounded-lg" />
          <div className="h-48 w-full bg-[var(--color-surface-muted)] rounded-lg" />
        </div>
        <div className="space-y-3">
          <div className="h-5 w-32 bg-[var(--color-surface-muted)] rounded-lg" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 w-full bg-[var(--color-surface-muted)] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!expense) {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-8 sm:py-12">
        <p className="text-[var(--color-text)]">Expense not found</p>
      </div>
    );
  }

  const edits: ExpenseEdit[] = expense.edits ?? [];
  const sortedEdits = [...edits].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const handleShare = () => {
    void shareLink({
      url: `${window.location.origin}/expenses/${expense._id}`,
      title: expense.title || "Expense",
    });
  };

  const handleDelete = async () => {
    try {
      await dispatch(deleteExpense(id)).unwrap();
      toast.success("Expense deleted");
      router.replace("/dashboard");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to delete expense");
    }
  };

  return (
    <div className="mx-auto max-w-6xl sm:px-8 py-2 sm:py-12 space-y-4 sm:space-y-10">
      {/* Header strip — heading left, actions right */}
      <div className="border-b border-[var(--color-border)] pb-6 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 w-full">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
              Expense Details
            </h1>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              View and track the history of this expense.
            </p>
          </div>
          <div className="flex gap-2 sm:gap-3">
            <Button onClick={() => router.push(`/expenses/${id}/edit`)}>
              <FiEdit3 size={16} className="mr-1.5" aria-hidden="true" />
              Edit
            </Button>
            {!isPersonalBucket && (
              <Button onClick={handleShare} size="sm">
                <FiShare2 size={16} className="mr-1.5" aria-hidden="true" />
                Share
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              className="text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10"
            >
              <FiTrash2 size={16} className="mr-1.5" aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Amount hero + title with bucket & category emoji prefix */}
      <div className="bg-[var(--color-surface)] p-4 sm:p-6 rounded-lg border border-[var(--color-border)]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Amount
            </p>
            <p className="mt-1 text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[var(--color-text)]">
              {formatCurrency(expense.amount, expense.currency || currency)}
            </p>
            {expense.amount === 0 ? (
              <p className="text-xs text-[var(--color-muted)] flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-muted)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-muted)]"></span>
                </span>
                Pay later
              </p>
            ) : (
              <p className="text-xs text-[var(--color-muted)]">
                {expense.posterName} paid {formatRelativeToNow(expense.paidAt)} for{" "}
                {`"${expense.title}"`}
              </p>
            )}
            <p className="italic max-w-3xl text-sm leading-7 text-[var(--color-text)] whitespace-pre-wrap break-words">
              {expense.notes}
            </p>
          </div>
          <div className="grid min-w-0 gap-4 sm:max-w-[52%] sm:grid-cols-2 sm:gap-5">
            {expense.bucketName && (
              <Link
                href={`/buckets/${expense.bucketId}`}
                className="flex min-w-0 items-center gap-2.5 rounded-md transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <EmojiBadge
                  color="var(--color-muted)"
                  emoji={expense.bucketEmoji}
                  className="shrink-0"
                />
                <div className="flex flex-col min-w-0 flex-wrap items-center gap-x-2 gap-y-1 items-start">
                  <h2 className="min-w-0 break-words text-base font-semibold leading-snug tracking-tight text-[var(--color-text)] sm:text-lg">
                    {expense.bucketName.charAt(0).toUpperCase() + expense.bucketName.slice(1)}
                  </h2>
                  <span className="shrink-0 rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
                    Bucket
                  </span>
                </div>
              </Link>
            )}

            {expense.categoryName && (
              <Link
                href={`/categories/${expense.categoryId}`}
                className="flex min-w-0 items-center gap-2.5 rounded-md transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <EmojiBadge
                  color={expense.categoryColor || ""}
                  emoji={expense.categoryEmoji}
                  className="shrink-0"
                />
                <div className="flex flex-col min-w-0 flex-wrap items-center gap-x-2 gap-y-1 items-start">
                  <h2 className="min-w-0 break-words text-base font-semibold leading-snug tracking-tight text-[var(--color-text)] sm:text-lg">
                    {expense.categoryName.charAt(0).toUpperCase() + expense.categoryName.slice(1)}
                  </h2>
                  <span className="shrink-0 rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
                    Category
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Images */}
      {expense.images?.length > 0 && (
        <div className="border-t border-[var(--color-border)] pt-6 sm:pt-8">
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text)]">
              Images
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Attached images related to the expense
            </p>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 mt-3">
            {expense.images.map((secureUrl, i) => (
              <div
                key={`${secureUrl}_${i}`}
                className="min-w-[220px] snap-center overflow-hidden rounded-lg border border-[var(--color-border)]"
              >
                <div className="relative h-40 w-full">
                  <img
                    src={secureUrl}
                    alt="Glimpse"
                    className="object-cover h-full w-full"
                    loading="lazy"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Location */}
      {expense.location &&
        (expense.location.latitude !== 0 || expense.location.longitude !== 0) && (
          <div className="border-t border-[var(--color-border)] pt-6 sm:pt-8">
            <div className="mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text)]">
                Location
              </h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                Trace where you were while posting this expense
              </p>
            </div>
            <GoogleMap
              latitude={expense.location.latitude}
              longitude={expense.location.longitude}
              address={expense.location.address}
              height={240}
            />
          </div>
        )}

      {/* Edit history trail */}
      {sortedEdits.length > 0 && (
        <section className="mt-6 border-t border-[var(--color-border)] pt-6 sm:mt-10 sm:pt-8">
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text)]">
              Expense Logs
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Trace the lifecycle of this expense
            </p>
          </div>

          <div className="relative ml-1 space-y-0 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:w-px before:bg-[var(--color-border)]">
            {sortedEdits.map((edit, index) => (
              <div key={index} className="relative flex gap-2 pb-2 last:pb-0">
                <span
                  aria-hidden="true"
                  className="relative z-10 mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-muted)] ring-1 ring-[var(--color-border)]"
                />
                <div className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-sm font-semibold tabular-nums text-[var(--color-text)]">
                      {formatCurrency(edit.amount, expense.currency || currency)}
                    </p>
                    <span className="text-xs text-[var(--color-muted)]">
                      {formatTimeAfter(expense.createdAt ?? edit.timestamp, edit.timestamp)}
                    </span>
                  </div>
                  {edit.notes && (
                    <p className="mt-1 text-xs text-[var(--color-muted)] whitespace-pre-wrap">
                      {edit.notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* List of transactions */}
      <section className="mt-10 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:mt-12 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--color-text)]">
            Recent in Category
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">More expenses from this category</p>
        </div>
        <ExpenseTable
          items={recent.items}
          isLoading={recent.loading}
          page={recentPage}
          totalPages={recent.totalPages}
          onPageChange={setRecentPage}
          emptyMessage="No expenses in this category for the selected range"
        />
      </section>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete expense"
        subtitle="Permanent action"
        description="This action cannot be undone."
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
