import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ connectToDatabase: vi.fn() }));
vi.mock("@/repositories/api-key.repository", () => ({
  default: {
    create: vi.fn(),
    findByPrefix: vi.fn(),
    listByUser: vi.fn(),
    findByIdForUser: vi.fn(),
    countActive: vi.fn(),
    createWithLimit: vi.fn(),
    revoke: vi.fn(),
    touchLastUsed: vi.fn(),
  },
}));
vi.mock("@/repositories/bucket.repository", () => ({ findBucketByUserId: vi.fn() }));
vi.mock("@/repositories/user.repository", () => ({ default: { findUserById: vi.fn() } }));
vi.mock("@/services/audit.service", () => ({ logAuditEvent: vi.fn() }));

import apiKeyService, {
  generateApiKey,
  hashApiKeySecret,
  parseApiKey,
} from "@/services/api-key.service";
import apiKeyRepository from "@/repositories/api-key.repository";
import { findBucketByUserId } from "@/repositories/bucket.repository";
import userRepository from "@/repositories/user.repository";
import { logAuditEvent } from "@/services/audit.service";

const userId = "507f1f77bcf86cd799439011";
const bucketId = "507f1f77bcf86cd799439012";
const recordId = "507f1f77bcf86cd799439013";

function record(overrides: Record<string, unknown> = {}) {
  const { prefix, secret } = generateApiKey();
  return {
    _id: new Types.ObjectId(recordId),
    userId: new Types.ObjectId(userId),
    name: "iPhone widgets",
    prefix,
    hashedKey: hashApiKeySecret(secret),
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
    // keep the matching secret available to the caller
    __secret: secret,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiKeyRepository.touchLastUsed).mockResolvedValue(undefined);
});

describe("api key helpers", () => {
  it("generates a parseable key", () => {
    const { key, prefix, secret } = generateApiKey();
    expect(key).toBe(`tmb_${prefix}_${secret}`);
    expect(parseApiKey(key)).toEqual({ prefix, secret });
  });

  it("generates unique prefixes", () => {
    expect(generateApiKey().prefix).not.toBe(generateApiKey().prefix);
  });

  it("rejects malformed keys", () => {
    expect(parseApiKey("")).toBeNull();
    expect(parseApiKey("tmb_short_secret")).toBeNull();
    expect(parseApiKey(`tmb_${"z".repeat(12)}_${"a".repeat(43)}`)).toBeNull();
  });

  it("hashes deterministically to a 64-char hex digest", () => {
    const hash = hashApiKeySecret("secret");
    expect(hash).toBe(hashApiKeySecret("secret"));
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe(hashApiKeySecret("other"));
  });
});

describe("apiKeyService.resolveBearer", () => {
  it("resolves a valid key to its owner", async () => {
    const doc = record();
    vi.mocked(apiKeyRepository.findByPrefix).mockResolvedValue(doc as never);
    vi.mocked(userRepository.findUserById).mockResolvedValue({
      _id: new Types.ObjectId(userId),
      name: "Bharat",
      username: "bharat",
    } as never);
    vi.mocked(findBucketByUserId).mockResolvedValue({
      _id: new Types.ObjectId(bucketId),
    } as never);

    const auth = await apiKeyService.resolveBearer(
      `tmb_${doc.prefix}_${(doc as { __secret: string }).__secret}`,
    );

    expect(auth).toMatchObject({
      id: userId,
      name: "Bharat",
      username: "bharat",
      bucketId,
      method: "api_key",
    });
  });

  it("rejects a wrong secret", async () => {
    const doc = record();
    vi.mocked(apiKeyRepository.findByPrefix).mockResolvedValue(doc as never);

    const { secret } = generateApiKey();
    await expect(
      apiKeyService.resolveBearer(`tmb_${doc.prefix}_${secret}`),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("rejects a revoked key", async () => {
    const doc = record({ revokedAt: new Date() });
    vi.mocked(apiKeyRepository.findByPrefix).mockResolvedValue(doc as never);

    await expect(
      apiKeyService.resolveBearer(`tmb_${doc.prefix}_${(doc as { __secret: string }).__secret}`),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("rejects an unknown prefix without touching the user", async () => {
    vi.mocked(apiKeyRepository.findByPrefix).mockResolvedValue(null);
    const { key } = generateApiKey();

    await expect(apiKeyService.resolveBearer(key)).rejects.toMatchObject({ statusCode: 401 });
    expect(userRepository.findUserById).not.toHaveBeenCalled();
  });

  it("rejects a malformed key without a repository lookup", async () => {
    await expect(apiKeyService.resolveBearer("nope")).rejects.toMatchObject({ statusCode: 401 });
    expect(apiKeyRepository.findByPrefix).not.toHaveBeenCalled();
  });
});

describe("apiKeyService.createKey", () => {
  it("refuses a sixth active key", async () => {
    vi.mocked(apiKeyRepository.createWithLimit).mockResolvedValue(null);

    await expect(apiKeyService.createKey(userId, { name: "sixth" })).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(apiKeyRepository.createWithLimit).toHaveBeenCalledWith(expect.anything(), 5);
    expect(logAuditEvent).not.toHaveBeenCalled();
  });

  it("creates a key, returns the secret once, and audits the action", async () => {
    vi.mocked(apiKeyRepository.createWithLimit).mockImplementation(async (data) => {
      return {
        _id: new Types.ObjectId(recordId),
        userId: new Types.ObjectId(data.userId),
        name: data.name,
        prefix: data.prefix,
        hashedKey: data.hashedKey,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      } as never;
    });

    const result = await apiKeyService.createKey(userId, { name: "iPhone widgets" });

    expect(parseApiKey(result.key)).not.toBeNull();
    expect(result.apiKey).toMatchObject({ id: recordId, name: "iPhone widgets" });
    expect(logAuditEvent).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: userId, entity: "api-key", action: "create" }),
    );
  });
});

describe("apiKeyService.revokeKey", () => {
  it("revokes an active key and audits it", async () => {
    const revokedAt = new Date();
    vi.mocked(apiKeyRepository.findByIdForUser).mockResolvedValue(record() as never);
    vi.mocked(apiKeyRepository.revoke).mockResolvedValue(record({ revokedAt }) as never);

    const result = await apiKeyService.revokeKey(userId, recordId);

    expect(result.revokedAt).toBe(revokedAt.toISOString());
    expect(logAuditEvent).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: userId, entity: "api-key", action: "revoke" }),
    );
  });

  it("is idempotent: an already revoked key is not audited twice", async () => {
    const existing = record({ revokedAt: new Date() });
    vi.mocked(apiKeyRepository.findByIdForUser).mockResolvedValue(existing as never);

    await apiKeyService.revokeKey(userId, recordId);

    expect(apiKeyRepository.revoke).not.toHaveBeenCalled();
    expect(logAuditEvent).not.toHaveBeenCalled();
  });

  it("fails for a key that does not belong to the user", async () => {
    vi.mocked(apiKeyRepository.findByIdForUser).mockResolvedValue(null);

    await expect(apiKeyService.revokeKey(userId, recordId)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
