import { expect, it } from "vitest";

import { toExpenseDraft } from "@/features/expenses/expense-draft";

it("keeps bucket, category and paid-at alongside the text fields", () => {
  expect(
    toExpenseDraft({
      title: "Coffee",
      amount: 120,
      notes: "morning",
      bucketId: "b1",
      categoryId: "c1",
      paidAt: "2026-12-06T09:30",
    }),
  ).toEqual({
    title: "Coffee",
    amount: 120,
    notes: "morning",
    bucketId: "b1",
    categoryId: "c1",
    paidAt: "2026-12-06T09:30",
  });
});

it("drops fields that are not part of an expense draft", () => {
  const draft = toExpenseDraft({ title: "Tea", bucketId: "b1" });

  expect(draft).toEqual({
    title: "Tea",
    amount: undefined,
    notes: undefined,
    bucketId: "b1",
    categoryId: undefined,
    paidAt: undefined,
  });
});
