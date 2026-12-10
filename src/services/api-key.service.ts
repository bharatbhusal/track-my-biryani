import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { connectToDatabase } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { API_KEY_ERRORS, AUTH_ERRORS, ERROR_CODES } from "@/constants/error-messages";
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from "@/constants/types/audit.types";
import type { ResolvedAuth } from "@/constants/types/auth.types";
import {
  MAX_ACTIVE_API_KEYS,
  type ApiKeySummary,
  type CreateApiKeyResult,
} from "@/constants/types/api-key.types";
import apiKeyRepository, { type ApiKeyDoc } from "@/repositories/api-key.repository";
import { findBucketByUserId } from "@/repositories/bucket.repository";
import userRepository from "@/repositories/user.repository";
import { logAuditEvent } from "@/services/audit.service";

const KEY_PREFIX = "tmb";
const MAX_ACTIVE_KEYS = MAX_ACTIVE_API_KEYS;
const LAST_USED_THROTTLE_MS = 60 * 1000;
const KEY_PATTERN = /^tmb_([a-f0-9]{12})_([A-Za-z0-9_-]{43})$/;

function generateApiKey(): { key: string; prefix: string; secret: string } {
  const prefix = randomBytes(6).toString("hex");
  const secret = randomBytes(32).toString("base64url");
  return { key: `${KEY_PREFIX}_${prefix}_${secret}`, prefix, secret };
}

function parseApiKey(key: string): { prefix: string; secret: string } | null {
  const match = KEY_PATTERN.exec(key);
  if (!match) return null;
  return { prefix: match[1], secret: match[2] };
}

function hashApiKeySecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

function hashesMatch(candidateHex: string, storedHex: string): boolean {
  const candidate = Buffer.from(candidateHex, "hex");
  const stored = Buffer.from(storedHex, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

function unauthorized(): AppError {
  return new AppError(AUTH_ERRORS.TOKEN_INVALID, 401, ERROR_CODES.UNAUTHORIZED);
}

function toSummary(doc: ApiKeyDoc): ApiKeySummary {
  return {
    id: doc._id.toString(),
    name: doc.name,
    prefix: doc.prefix,
    createdAt: (doc.createdAt ?? new Date()).toISOString(),
    ...(doc.lastUsedAt ? { lastUsedAt: doc.lastUsedAt.toISOString() } : {}),
    ...(doc.expiresAt ? { expiresAt: doc.expiresAt.toISOString() } : {}),
    ...(doc.revokedAt ? { revokedAt: doc.revokedAt.toISOString() } : {}),
  };
}

// Resolves `Authorization: Bearer <key>` to the owning user. The key inherits
// exactly that user's permissions: every downstream check still runs on userId.
async function resolveBearer(rawKey: string): Promise<ResolvedAuth> {
  await connectToDatabase();

  const parsed = parseApiKey(rawKey);
  if (!parsed) throw unauthorized();

  const record = await apiKeyRepository.findByPrefix(parsed.prefix);
  if (!record?.hashedKey) throw unauthorized();
  if (record.revokedAt) throw unauthorized();
  if (record.expiresAt && record.expiresAt <= new Date()) throw unauthorized();
  if (!hashesMatch(hashApiKeySecret(parsed.secret), record.hashedKey)) throw unauthorized();

  const userId = record.userId.toString();
  const [user, bucket] = await Promise.all([
    userRepository.findUserById(userId),
    findBucketByUserId(userId),
  ]);
  if (!user || !bucket) throw unauthorized();

  void apiKeyRepository
    .touchLastUsed(record._id.toString(), new Date(Date.now() - LAST_USED_THROTTLE_MS))
    .catch(() => {
      // Usage tracking must never fail a request.
    });

  return {
    id: userId,
    name: user.name,
    username: user.username,
    bucketId: bucket._id.toString(),
    method: "api_key",
  };
}

async function createKey(userId: string, input: { name: string }): Promise<CreateApiKeyResult> {
  const { key, prefix, secret } = generateApiKey();
  const record = await apiKeyRepository.createWithLimit(
    {
      userId,
      name: input.name,
      prefix,
      hashedKey: hashApiKeySecret(secret),
    },
    MAX_ACTIVE_KEYS,
  );
  if (!record) {
    throw new AppError(
      API_KEY_ERRORS.LIMIT_REACHED,
      409,
      ERROR_CODES.API_KEY_LIMIT_REACHED,
    );
  }

  await logAuditEvent({
    actorId: userId,
    action: AUDIT_ACTIONS.CREATE,
    entity: AUDIT_ENTITIES.API_KEY,
    entityId: record._id.toString(),
    note: `Created API key "${record.name}"`,
    metadata: { name: record.name, prefix: record.prefix },
  });

  return { key, apiKey: toSummary(record) };
}

async function listKeys(userId: string): Promise<ApiKeySummary[]> {
  const records = await apiKeyRepository.listByUser(userId);
  return records.map(toSummary);
}

async function revokeKey(userId: string, id: string): Promise<ApiKeySummary> {
  const existing = await apiKeyRepository.findByIdForUser(userId, id);
  if (!existing) {
    throw new AppError(API_KEY_ERRORS.NOT_FOUND, 404, ERROR_CODES.NOT_FOUND);
  }
  if (existing.revokedAt) {
    return toSummary(existing);
  }

  const updated = await apiKeyRepository.revoke(userId, id, new Date());
  if (updated) {
    await logAuditEvent({
      actorId: userId,
      action: AUDIT_ACTIONS.REVOKE,
      entity: AUDIT_ENTITIES.API_KEY,
      entityId: updated._id.toString(),
      note: `Revoked API key "${updated.name}"`,
      metadata: { name: updated.name, prefix: updated.prefix },
    });
  }

  return toSummary(updated ?? existing);
}

const apiKeyService = {
  createKey,
  listKeys,
  revokeKey,
  resolveBearer,
};

export default apiKeyService;

// Pure helpers exported for unit tests.
export { generateApiKey, hashApiKeySecret, parseApiKey, MAX_ACTIVE_KEYS };
