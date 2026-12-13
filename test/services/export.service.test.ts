import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/query-builders/membership", () => ({
  getValidBuckets: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repositories/export.repository", () => ({ default: { getExportData: vi.fn() } }));
vi.mock("@/services/fx.service", () => ({
  getConversionContext: vi.fn(),
  default: { getConversionContext: vi.fn() },
}));

import exportRepository from "@/repositories/export.repository";
import exportService from "@/services/export.service";
import { getConversionContext } from "@/services/fx.service";

const userId = "507f1f77bcf86cd799439011";
const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getConversionContext).mockResolvedValue(conversion);
  vi.mocked(exportRepository.getExportData).mockResolvedValue({
    categories: [{ _id: { toString: () => "c1" }, name: "Food", color: "#fff" }],
    expenses: [
      {
        _id: { toString: () => "e1" },
        title: "Chai",
        amount: 100,
        currency: "INR",
        categoryId: { toString: () => "c1" },
        images: [],
        location: {},
        paidAt: new Date("2026-12-01T00:00:00Z"),
      },
    ],
    monthlyExpenses: [{ amount: 100, currency: "INR" }],
  } as never);
});

describe("exportService.getExport", () => {
  it("includes the converted amount alongside the original", async () => {
    const result = await exportService.getExport(userId, "expenses");
    const payload = JSON.parse(result.data) as {
      expenses: {
        amount: number;
        currency: string;
        amountPreferred: number;
        preferredCurrency: string;
      }[];
    };

    expect(payload.expenses[0]).toMatchObject({
      amount: 100,
      currency: "INR",
      amountPreferred: 160,
      preferredCurrency: "NPR",
    });
  });

  it("converts the monthly spend total", async () => {
    const result = await exportService.getExport(userId, "all");
    const payload = JSON.parse(result.data) as {
      analytics: { totalMonthlySpend: number };
    };

    expect(payload.analytics.totalMonthlySpend).toBe(160);
  });
});
