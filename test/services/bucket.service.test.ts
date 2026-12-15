import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/repositories/bucket.repository", () => ({
  default: {
    findBucketById: vi.fn(),
    findUsersByIds: vi.fn(),
    getFilteredBucketExpenseStats: vi.fn(),
    searchBuckets: vi.fn(),
  },
}));
vi.mock("@/services/fx.service", () => ({
  getConversionContext: vi.fn(),
  default: { getConversionContext: vi.fn() },
}));

import bucketRepository from "@/repositories/bucket.repository";
import bucketService from "@/services/bucket.service";
import { getConversionContext } from "@/services/fx.service";

const userId = "507f1f77bcf86cd799439011";
const bucketId = "507f1f77bcf86cd799439012";
const conversion = { preferred: "NPR" as const, rates: { USD: 1, INR: 80, NPR: 128 } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getConversionContext).mockResolvedValue(conversion);
  vi.mocked(bucketRepository.findUsersByIds).mockResolvedValue([]);
  vi.mocked(bucketRepository.findBucketById).mockResolvedValue({
    _id: new Types.ObjectId(bucketId),
    ownerId: new Types.ObjectId(userId),
    name: "Trip",
    icon: "✈️",
    isPersonal: false,
    members: [
      {
        userId: new Types.ObjectId(userId),
        role: "owner",
        status: "accepted",
      },
    ],
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  } as never);
  vi.mocked(bucketRepository.getFilteredBucketExpenseStats).mockResolvedValue({
    total: 160,
    count: 1,
  });
});

describe("bucketService read paths", () => {
  it("converts the bucket list totals", async () => {
    vi.mocked(bucketRepository.searchBuckets).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
    });

    await bucketService.searchBuckets(userId, {});

    expect(bucketRepository.searchBuckets).toHaveBeenCalledWith(
      userId,
      expect.anything(),
      conversion,
    );
  });

  it("converts bucket detail stats", async () => {
    const result = await bucketService.getBucketStats(userId, bucketId, {});

    expect(bucketRepository.getFilteredBucketExpenseStats).toHaveBeenCalledWith(
      bucketId,
      expect.anything(),
      conversion,
    );
    expect(result.totalAmount).toBe(160);
  });
});
