import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/query-builders", () => ({
  applyBucketScope: vi.fn().mockResolvedValue(undefined),
  applyOwnerFilter: vi.fn(),
  buildCategoryQuery: vi.fn(),
  buildExpenseQuery: vi.fn(),
}));
vi.mock("@/lib/query-builders/membership", () => ({
  getValidBuckets: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repositories/category.repository", () => ({
  default: {
    listCategoriesWithStats: vi.fn(),
    getCategoryByIdForMember: vi.fn(),
    listCategoryIds: vi.fn(),
    searchCategories: vi.fn(),
  },
}));
vi.mock("@/repositories/expense.repository", () => ({
  default: {
    getCategoryRangeStats: vi.fn(),
    getFilteredCategoryDistribution: vi.fn(),
    getExpenseStatsForCategories: vi.fn(),
  },
}));
vi.mock("@/repositories/bucket.repository", () => ({ findBucketById: vi.fn() }));
vi.mock("@/repositories/user.repository", () => ({ default: { findUserById: vi.fn() } }));
vi.mock("@/services/audit.service", () => ({ logAuditEvent: vi.fn() }));
vi.mock("@/services/fx.service", () => ({
  getConversionContext: vi.fn(),
  default: { getConversionContext: vi.fn() },
}));

import { buildCategoryQuery, buildExpenseQuery } from "@/lib/query-builders";
import categoryRepository from "@/repositories/category.repository";
import expenseRepository from "@/repositories/expense.repository";
import categoryService from "@/services/category.service";
import { getConversionContext } from "@/services/fx.service";

const userId = "507f1f77bcf86cd799439011";
const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getConversionContext).mockResolvedValue(conversion);
  vi.mocked(buildExpenseQuery).mockResolvedValue({
    query: {},
    sort: {},
    skip: 0,
    limit: 1,
  });
  vi.mocked(buildCategoryQuery).mockResolvedValue({
    query: {},
    sort: {},
    skip: 0,
    limit: 100,
  });
  vi.mocked(categoryRepository.listCategoriesWithStats).mockResolvedValue([] as never);
  vi.mocked(categoryRepository.getCategoryByIdForMember).mockResolvedValue({
    _id: "c1",
    bucketId: new Types.ObjectId(),
  } as never);
  vi.mocked(categoryRepository.listCategoryIds).mockResolvedValue([
    new Types.ObjectId("507f1f77bcf86cd799439012"),
  ]);
  vi.mocked(expenseRepository.getCategoryRangeStats).mockResolvedValue({
    total: 0,
    count: 0,
    avg: 0,
    min: 0,
    max: 0,
    pct: 0,
    trend: [],
  });
  vi.mocked(expenseRepository.getFilteredCategoryDistribution).mockResolvedValue([]);
  vi.mocked(expenseRepository.getExpenseStatsForCategories).mockResolvedValue({
    total: 0,
    min: 0,
    max: 0,
    avg: 0,
    expenseCount: 0,
  });
});

describe("categoryService read paths", () => {
  it("converts category stats in the preferred currency", async () => {
    await categoryService.listCategoriesWithStats(userId, {});

    expect(categoryRepository.listCategoriesWithStats).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Date),
      expect.any(Date),
      expect.anything(),
      conversion,
    );
  });

  it("converts a category's range stats", async () => {
    await categoryService.getCategoryStats(
      userId,
      "c1",
      "2026-12-01T00:00:00.000Z",
      "2026-12-31T00:00:00.000Z",
    );

    expect(expenseRepository.getCategoryRangeStats).toHaveBeenCalledWith(
      userId,
      "c1",
      expect.any(Date),
      expect.any(Date),
      expect.any(String),
      conversion,
    );
  });

  it("converts the category distribution", async () => {
    await categoryService.getCategoryDistribution(userId, {});

    expect(expenseRepository.getFilteredCategoryDistribution).toHaveBeenCalledWith({}, conversion);
  });

  it("converts the category stats summary", async () => {
    await categoryService.getCategoryStatsSummary(userId, {});

    expect(expenseRepository.getExpenseStatsForCategories).toHaveBeenCalledWith(
      expect.any(Array),
      expect.any(Date),
      expect.any(Date),
      undefined,
      conversion,
    );
  });
});
