/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CurrencyNotice, CurrencySelector } from "@/components/forms/currency-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/modals/dialog";
import { useAllBuckets } from "@/lib/api/buckets";
import { useCreateBudgetMutation, useUpdateBudgetMutation } from "@/lib/api/budgets";
import { useGetRatesQuery } from "@/lib/api/preferences";
import { normalizeCurrency } from "@/lib/currency";
import { useAppSelector } from "@/store/hooks";
import type { CurrencyCode } from "@/constants/currencies";
import { useLazySearchCategoriesQuery } from "@/lib/api/categories";
import { scopedCategoryRequest } from "@/lib/filters";
import type { BudgetItem } from "@/constants/types/budget.types";
import type { CategoryItem } from "@/constants/types/expense.types";

type Props = {
  open: boolean;
  onClose: () => void;
  budget?: BudgetItem | null;
};

export function BudgetFormDialog({ open, onClose, budget }: Props) {
  const [createBudget] = useCreateBudgetMutation();
  const [updateBudget] = useUpdateBudgetMutation();
  const { buckets } = useAllBuckets();
  const isEditing = !!budget;

  const preferredCurrency = useAppSelector((s) => s.preferences.currency);
  const { data: ratesData } = useGetRatesQuery();
  const [bucketId, setBucketId] = useState(budget?.bucketId ?? "");
  const [categoryId, setCategoryId] = useState<string | "">(budget?.categoryId ?? "");
  const [amount, setAmount] = useState(String(budget?.amount ?? ""));
  const [currency, setCurrency] = useState<CurrencyCode>(
    normalizeCurrency(budget?.currency, preferredCurrency),
  );
  const [period, setPeriod] = useState<BudgetItem["period"]>(budget?.period ?? "monthly");
  const [loading, setLoading] = useState(false);
  const [cats, setCats] = useState<CategoryItem[]>([]);
  const [searchCategories] = useLazySearchCategoriesQuery();

  // `buckets` is a fresh array on every render, so a reset effect that depends
  // on it would restore the original values after every keystroke. Guard with
  // a key that only changes when the dialog opens or another budget is edited.
  const resetKey = `${open ? "open" : "closed"}:${budget?._id ?? "new"}`;
  const lastResetKey = useRef(resetKey);

  useEffect(() => {
    if (lastResetKey.current === resetKey) return;
    lastResetKey.current = resetKey;
    if (!open) return;
    setBucketId(budget?.bucketId ?? buckets[0]?._id ?? "");
    setCategoryId(budget?.categoryId ?? "");
    setAmount(String(budget?.amount ?? ""));
    setCurrency(normalizeCurrency(budget?.currency, preferredCurrency));
    setPeriod(budget?.period ?? "monthly");
  }, [open, budget, buckets, preferredCurrency, resetKey]);

  // Fill the default bucket once buckets load, without clobbering a choice.
  useEffect(() => {
    if (open && !bucketId && buckets[0]) setBucketId(buckets[0]._id);
  }, [open, buckets, bucketId]);

  useEffect(() => {
    if (!open || !bucketId) return;
    searchCategories(scopedCategoryRequest(bucketId))
      .unwrap()
      .then((r) => setCats(r.items))
      .catch(() => setCats([]));
  }, [open, bucketId, searchCategories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!bucketId) return toast.error("Select a bucket");
    if (!num || num <= 0) return toast.error("Enter a valid amount");

    setLoading(true);
    try {
      if (isEditing && budget) {
        await updateBudget({
          id: budget._id,
          data: {
            bucketId,
            categoryId: categoryId || null,
            amount: num,
            currency,
            period,
          },
        }).unwrap();
        toast.success("Budget updated");
      } else {
        await createBudget({
          bucketId,
          categoryId: categoryId || null,
          amount: num,
          period,
        }).unwrap();
        toast.success("Budget created");
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save budget");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Budget" : "New Budget"}
      subtitle={isEditing ? "Update budget" : "Create budget per bucket/category"}
      description={
        isEditing
          ? "Update amount, period or move to another bucket"
          : "At most one per bucket/category/period"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <Label>Bucket</Label>
          <Select value={bucketId} onChange={(e) => setBucketId(e.target.value)}>
            {buckets.map((b) => (
              <option key={b._id} value={b._id}>
                {b.icon ?? "📁"} {b.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Category</Label>
          <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Bucket budget (no category)</option>
            {cats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.emoji ?? "🏷️"} {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Period</Label>
          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value as BudgetItem["period"])}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Amount</Label>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {isEditing ? (
            <CurrencySelector
              value={currency}
              onChange={setCurrency}
              preferred={preferredCurrency}
              amount={Number(amount) || undefined}
              rates={ratesData?.rates}
            />
          ) : (
            <CurrencyNotice currency={preferredCurrency} />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onClose();
            }}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : isEditing ? "Save" : "Create"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function AddBudgetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <BudgetFormDialog open={open} onClose={onClose} budget={null} />;
}
