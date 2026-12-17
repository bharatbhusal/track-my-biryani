import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/repositories/user.repository", () => ({
  default: { findUserByIdIncludingPassword: vi.fn() },
}));
vi.mock("@/repositories/google-identity.repository", () => ({
  default: { findByUserId: vi.fn() },
}));
vi.mock("@/repositories/bucket.repository", () => ({
  findBucketByUserId: vi.fn(),
}));
vi.mock("@/services/preference.service", () => ({
  default: { getCurrency: vi.fn() },
}));

import userRepository from "@/repositories/user.repository";
import googleIdentityRepository from "@/repositories/google-identity.repository";
import { findBucketByUserId } from "@/repositories/bucket.repository";
import preferenceService from "@/services/preference.service";
import userService from "@/services/user.service";

const userId = "507f1f77bcf86cd799439011";
const bucketId = "507f1f77bcf86cd799439012";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(userRepository.findUserByIdIncludingPassword).mockResolvedValue({
    _id: new Types.ObjectId(userId),
    name: "Bharat Bhusal",
    username: "bharat",
    avatar: undefined,
    password: "hashed",
  } as never);
  vi.mocked(findBucketByUserId).mockResolvedValue({ _id: new Types.ObjectId(bucketId) } as never);
  vi.mocked(googleIdentityRepository.findByUserId).mockResolvedValue(null);
});

describe("userService.getCurrentUser", () => {
  it("includes the user's preferred currency in the profile", async () => {
    vi.mocked(preferenceService.getCurrency).mockResolvedValue("NPR");

    const profile = await userService.getCurrentUser(userId);

    expect(profile.currency).toBe("NPR");
    expect(preferenceService.getCurrency).toHaveBeenCalledWith(userId);
  });

  it("defaults the currency to INR when the user has no preference", async () => {
    vi.mocked(preferenceService.getCurrency).mockResolvedValue("INR");

    const profile = await userService.getCurrentUser(userId);

    expect(profile.currency).toBe("INR");
  });
});
