import { Types } from "mongoose";
import { describe, expect, it } from "vitest";

import { toBudgetItem } from "@/repositories/budget.repository";

const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };
const budgetId = "507f1f77bcf86cd799439013";
const bucketId = "507f1f77bcf86cd799439012";
const userId = "507f1f77bcf86cd799439011";

function budget(overrides: Record<string, unknown> = {}) {
  return {
    _id: new Types.ObjectId(budgetId),
    bucketId: new Types.ObjectId(bucketId),
    categoryId: null,
    ownerId: new Types.ObjectId(userId),
    amount: 100,
    currency: "INR",
    period: "monthly",
    ...overrides,
  };
}

describe("toBudgetItem", () => {
  it("keeps the stored amount/currency and adds the converted amount", () => {
    const item = toBudgetItem(
      budget(),
      new Map([[bucketId, { name: "Home" }]]),
      new Map(),
      new Map([[budgetId, 64]]),
      conversion,
    );

    expect(item.amount).toBe(100);
    expect(item.currency).toBe("INR");
    expect(item.amountPreferred).toBe(160);
    expect(item.preferredCurrency).toBe("NPR");
    expect(item.spent).toBe(64);
    expect(item.remaining).toBe(96);
    expect(item.pct).toBe(40);
  });

  it("treats a legacy budget without currency as INR", () => {
    const item = toBudgetItem(
      budget({ currency: undefined }),
      new Map(),
      new Map(),
      new Map(),
      conversion,
    );

    expect(item.currency).toBe("INR");
    expect(item.amountPreferred).toBe(160);
  });
});
