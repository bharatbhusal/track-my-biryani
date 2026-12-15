import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/repositories/preference.repository", () => ({
  default: {
    findByUserId: vi.fn(),
    upsertCurrency: vi.fn(),
  },
}));
vi.mock("@/services/audit.service", () => ({ logAuditEvent: vi.fn() }));

import preferenceRepository from "@/repositories/preference.repository";
import preferenceService from "@/services/preference.service";
import { logAuditEvent } from "@/services/audit.service";

const userId = "507f1f77bcf86cd799439011";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("preferenceService.getCurrency", () => {
  it("defaults to INR when the user has no preference", async () => {
    vi.mocked(preferenceRepository.findByUserId).mockResolvedValue(null);

    await expect(preferenceService.getCurrency(userId)).resolves.toBe("INR");
  });

  it("returns the stored currency", async () => {
    vi.mocked(preferenceRepository.findByUserId).mockResolvedValue({ currency: "NPR" } as never);

    await expect(preferenceService.getCurrency(userId)).resolves.toBe("NPR");
  });
});

describe("preferenceService.setCurrency", () => {
  it("upserts the currency and audits the change", async () => {
    vi.mocked(preferenceRepository.upsertCurrency).mockResolvedValue("NPR");

    await expect(preferenceService.setCurrency(userId, "NPR")).resolves.toBe("NPR");
    expect(preferenceRepository.upsertCurrency).toHaveBeenCalledWith(userId, "NPR");
    expect(logAuditEvent).toHaveBeenCalledTimes(1);
  });

  it("rejects an unsupported currency without writing", async () => {
    await expect(preferenceService.setCurrency(userId, "GBP" as never)).rejects.toThrow();

    expect(preferenceRepository.upsertCurrency).not.toHaveBeenCalled();
  });
});
