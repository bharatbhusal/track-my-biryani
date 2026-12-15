import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/query-builders", () => ({ buildExpenseQuery: vi.fn() }));
vi.mock("@/lib/query-builders/membership", () => ({
  getValidBuckets: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repositories/expense.repository", () => ({
  default: {
    createExpense: vi.fn(),
    updateExpense: vi.fn(),
    deleteExpense: vi.fn(),
    getExpenseByIdForMember: vi.fn(),
    searchExpenses: vi.fn(),
    getExpenseOverviewStats: vi.fn(),
    getChartData: vi.fn(),
  },
}));
vi.mock("@/repositories/category.repository", () => ({
  categoryExistsInBucket: vi.fn(),
  ensureCategoryInBucket: vi.fn(),
  getCategoryById: vi.fn(),
}));
vi.mock("@/repositories/bucket.repository", () => ({
  findBucketById: vi.fn(),
  isMember: vi.fn(),
}));
vi.mock("@/services/fx.service", () => ({
  getConversionContext: vi.fn(),
  default: { getConversionContext: vi.fn(), getRates: vi.fn() },
}));
vi.mock("@/services/audit.service", () => ({ logAuditEvent: vi.fn() }));
vi.mock("@/services/preference.service", () => ({
  default: { getCurrency: vi.fn(), setCurrency: vi.fn() },
}));

import type { ExpenseItem } from "@/constants/types/expense.types";
import { buildExpenseQuery } from "@/lib/query-builders";
import { categoryExistsInBucket } from "@/repositories/category.repository";
import { isMember } from "@/repositories/bucket.repository";
import expenseRepository from "@/repositories/expense.repository";
import expenseService from "@/services/expense.service";
import { getConversionContext } from "@/services/fx.service";
import preferenceService from "@/services/preference.service";

const userId = "507f1f77bcf86cd799439011";
const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getConversionContext).mockResolvedValue(conversion);
  vi.mocked(buildExpenseQuery).mockResolvedValue({
    query: {},
    sort: { paidAt: -1 },
    skip: 0,
    limit: 20,
  });
});

describe("expenseService read paths", () => {
  it("aggregates overview stats in the preferred currency", async () => {
    vi.mocked(expenseRepository.getExpenseOverviewStats).mockResolvedValue({
      total: 160,
      count: 1,
      avg: 160,
      min: 160,
      max: 160,
      categoriesCount: 1,
    });

    await expenseService.getExpenseOverviewStats(userId, {});

    expect(expenseRepository.getExpenseOverviewStats).toHaveBeenCalledWith({}, conversion);
  });

  it("aggregates chart data in the preferred currency", async () => {
    vi.mocked(expenseRepository.getChartData).mockResolvedValue({
      series: [],
      categoryColors: {},
    });

    await expenseService.getChartData(userId, {});

    expect(expenseRepository.getChartData).toHaveBeenCalledWith(
      {},
      expect.any(Date),
      expect.any(Date),
      conversion,
    );
  });

  it("adds amountPreferred to each searched expense", async () => {
    vi.mocked(expenseRepository.searchExpenses).mockResolvedValue({
      items: [
        {
          _id: "e1",
          title: "Chai",
          amount: 100,
          currency: "INR",
          paidAt: "2026-12-01T00:00:00.000Z",
          categoryId: "c1",
          images: [],
          location: {},
        } as unknown as ExpenseItem,
      ],
      total: 1,
      page: 1,
      totalPages: 1,
    });

    const result = await expenseService.searchExpenses(userId, {});

    expect(result.items[0].amountPreferred).toBe(160);
    expect(result.items[0].preferredCurrency).toBe("NPR");
  });

  it("adds amountPreferred to the expense detail", async () => {
    vi.mocked(expenseRepository.getExpenseByIdForMember).mockResolvedValue({
      _id: "e1",
      amount: 100,
      currency: "INR",
    } as never);

    const result = await expenseService.getExpense(userId, "e1");

    expect(result.amountPreferred).toBe(160);
  });
});

describe("expenseService write paths", () => {
  const bucketId = "507f1f77bcf86cd799439012";
  const categoryId = "507f1f77bcf86cd799439013";
  const auth = { id: userId } as never;

  beforeEach(() => {
    vi.mocked(preferenceService.getCurrency).mockResolvedValue("NPR");
    vi.mocked(isMember).mockResolvedValue(true);
    vi.mocked(categoryExistsInBucket).mockResolvedValue(true);
    vi.mocked(expenseRepository.createExpense).mockResolvedValue({ _id: "e1" } as never);
  });

  it("stores the preferred currency on create, ignoring the client's", async () => {
    await expenseService.createExpense(auth, {
      title: "Chai",
      amount: 100,
      categoryId,
      bucketId,
      currency: "USD",
    });

    expect(expenseRepository.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({ currency: "NPR" }),
    );
  });

  it("rejects an unsupported currency", async () => {
    await expect(
      expenseService.createExpense(auth, {
        title: "Chai",
        amount: 100,
        categoryId,
        bucketId,
        currency: "GBP",
      }),
    ).rejects.toThrow();

    expect(expenseRepository.createExpense).not.toHaveBeenCalled();
  });

  it("persists an explicitly selected currency on update", async () => {
    vi.mocked(expenseRepository.getExpenseByIdForMember).mockResolvedValue({
      _id: "e1",
      userId: new Types.ObjectId(userId),
      bucketId: new Types.ObjectId(bucketId),
      categoryId,
    } as never);
    vi.mocked(expenseRepository.updateExpense).mockResolvedValue({ _id: "e1" } as never);

    await expenseService.updateExpense(userId, "e1", { currency: "USD" });

    expect(expenseRepository.updateExpense).toHaveBeenCalledWith(
      userId,
      "e1",
      expect.objectContaining({ currency: "USD" }),
    );
  });
});
