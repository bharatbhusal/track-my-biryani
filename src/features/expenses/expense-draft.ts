export type ExpenseDraft = {
  title?: string;
  amount?: number;
  notes?: string;
  bucketId?: string;
  categoryId?: string;
  paidAt?: string;
};

/**
 * The fields kept in the persisted expense draft. Bucket, category and time
 * are included on purpose: a half-filled expense is only useful if reopening
 * it restores the full entry state, not just its text.
 */
export function toExpenseDraft(values: Partial<ExpenseDraft>): ExpenseDraft {
  return {
    title: values.title,
    amount: values.amount,
    notes: values.notes,
    bucketId: values.bucketId,
    categoryId: values.categoryId,
    paidAt: values.paidAt,
  };
}
