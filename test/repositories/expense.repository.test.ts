import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/Expense", () => ({
  ExpenseModel: { aggregate: vi.fn(), find: vi.fn(), countDocuments: vi.fn() },
}));
vi.mock("@/models/Category", () => ({
  CategoryModel: { find: vi.fn(() => ({ lean: vi.fn().mockResolvedValue([]) })) },
}));
vi.mock("@/models/Bucket", () => ({ BucketModel: {} }));
vi.mock("@/models/User", () => ({ UserModel: {} }));

import { ExpenseModel } from "@/models/Expense";
import expenseRepository from "@/repositories/expense.repository";

const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

type Stage = Record<string, any>;

function factorFor(stage: Stage, currency: string): number {
  const branches = stage.$addFields._amount.$multiply[1].$switch.branches as Stage[];
  return branches.find((branch) => branch.case.$eq[1] === currency)?.then ?? 1;
}

function pipelineOf(call: number): Stage[] {
  return vi.mocked(ExpenseModel.aggregate).mock.calls[call][0] as unknown as Stage[];
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("expense aggregation conversion", () => {
  it("converts each expense before summing overview stats", async () => {
    vi.mocked(ExpenseModel.aggregate).mockResolvedValue([
      { total: 310, count: 3, avg: 103.33, min: 50, max: 160, categories: [] },
    ] as never);

    await expenseRepository.getExpenseOverviewStats({}, conversion);

    const pipeline = pipelineOf(0);
    const stage = pipeline.find((s) => s.$addFields)!;
    const group = pipeline.find((s) => s.$group)!;

    expect(pipeline.indexOf(stage)).toBeLessThan(pipeline.indexOf(group));
    expect(group.$group.total.$sum).toBe("$_amount");
    expect(group.$group.min.$min).toBe("$_amount");

    // Evaluate the emitted factors against mixed-currency records.
    const docs = [
      { amount: 100, currency: "INR" },
      { amount: 100, currency: "NPR" },
      { amount: 50, currency: "GBP" },
    ];
    const total = docs.reduce((sum, doc) => sum + doc.amount * factorFor(stage, doc.currency), 0);

    expect(total).toBe(160 + 100 + 50);
  });

  it("converts chart amounts too", async () => {
    vi.mocked(ExpenseModel.aggregate).mockResolvedValue([] as never);

    await expenseRepository.getChartData({}, new Date(0), new Date(), conversion);

    const pipeline = pipelineOf(0);
    const group = pipeline.find((s) => s.$group)!;

    expect(group.$group.total.$sum).toBe("$_amount");
  });
});
