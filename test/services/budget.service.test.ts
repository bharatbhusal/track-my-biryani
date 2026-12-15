import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/query-builders/membership", () => ({ getValidBuckets: vi.fn() }));
vi.mock("@/repositories/budget.repository", () => ({
  default: {
    createBudget: vi.fn(),
    findBudgetById: vi.fn(),
    updateBudget: vi.fn(),
    deleteBudget: vi.fn(),
    buildGroups: vi.fn(),
  },
}));
vi.mock("@/repositories/bucket.repository", () => ({ findBucketById: vi.fn() }));
vi.mock("@/repositories/category.repository", () => ({
  ensureCategoryInBucket: vi.fn(),
  getCategoryById: vi.fn(),
}));
vi.mock("@/services/audit.service", () => ({ logAuditEvent: vi.fn() }));
vi.mock("@/services/fx.service", () => ({
  getConversionContext: vi.fn(),
  default: { getConversionContext: vi.fn() },
}));

import { getValidBuckets } from "@/lib/query-builders/membership";
import budgetRepository from "@/repositories/budget.repository";
import { findBucketById } from "@/repositories/bucket.repository";
import budgetService from "@/services/budget.service";
import { getConversionContext } from "@/services/fx.service";

const userId = "507f1f77bcf86cd799439011";
const bucketId = "507f1f77bcf86cd799439012";
const budgetId = "507f1f77bcf86cd799439013";
const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getConversionContext).mockResolvedValue(conversion);
  vi.mocked(getValidBuckets).mockResolvedValue([new Types.ObjectId(bucketId)]);
  vi.mocked(findBucketById).mockResolvedValue({
    name: "Home",
    icon: "🏠",
    isPersonal: true,
  } as never);
  vi.mocked(budgetRepository.buildGroups).mockResolvedValue([]);
  vi.mocked(budgetRepository.createBudget).mockResolvedValue({
    _id: new Types.ObjectId(budgetId),
  } as never);
});

describe("budgetService.createBudgetService", () => {
  it("stores the preferred currency when none is supplied", async () => {
    await budgetService.createBudgetService(userId, {
      bucketId,
      amount: 100,
      period: "monthly",
    });

    expect(budgetRepository.createBudget).toHaveBeenCalledWith(
      expect.objectContaining({ currency: "NPR" }),
    );
  });
});

describe("budgetService.updateBudgetService", () => {
  it("persists an explicitly selected currency", async () => {
    vi.mocked(budgetRepository.findBudgetById).mockResolvedValue({
      _id: new Types.ObjectId(budgetId),
      ownerId: new Types.ObjectId(userId),
      bucketId: new Types.ObjectId(bucketId),
      categoryId: null,
      amount: 100,
      currency: "INR",
      period: "monthly",
    } as never);
    vi.mocked(budgetRepository.updateBudget).mockResolvedValue({
      _id: new Types.ObjectId(budgetId),
    } as never);

    await budgetService.updateBudgetService(userId, budgetId, { amount: 200, currency: "USD" });

    expect(budgetRepository.updateBudget).toHaveBeenCalledWith(
      budgetId,
      expect.objectContaining({ amount: 200, currency: "USD" }),
    );
  });
});

describe("budgetService.listBudgetsService", () => {
  it("builds groups with the user's conversion context", async () => {
    await budgetService.listBudgetsService(userId);

    expect(budgetRepository.buildGroups).toHaveBeenCalledWith(userId, conversion);
  });
});
