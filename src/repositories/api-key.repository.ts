import mongoose, { Types } from "mongoose";

import { ApiKeyModel } from "@/models/ApiKey";

export type ApiKeyDoc = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  prefix: string;
  hashedKey?: string;
  scopes?: string[];
  lastUsedAt?: Date;
  expiresAt?: Date;
  revokedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

function toObjectId(value: string): Types.ObjectId | null {
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;
}

async function create(data: {
  userId: string;
  name: string;
  prefix: string;
  hashedKey: string;
}): Promise<ApiKeyDoc> {
  const doc = await ApiKeyModel.create({
    userId: new Types.ObjectId(data.userId),
    name: data.name,
    prefix: data.prefix,
    hashedKey: data.hashedKey,
  });
  return doc.toObject() as unknown as ApiKeyDoc;
}

async function findByPrefix(prefix: string): Promise<ApiKeyDoc | null> {
  const doc = await ApiKeyModel.findOne({ prefix }).select("+hashedKey").lean();
  return (doc as unknown as ApiKeyDoc | null) ?? null;
}

async function listByUser(userId: string): Promise<ApiKeyDoc[]> {
  const id = toObjectId(userId);
  if (!id) return [];
  const docs = await ApiKeyModel.find({ userId: id }).sort({ createdAt: -1 }).lean();
  return docs as unknown as ApiKeyDoc[];
}

async function findByIdForUser(userId: string, id: string): Promise<ApiKeyDoc | null> {
  const keyId = toObjectId(id);
  const userIdValue = toObjectId(userId);
  if (!keyId || !userIdValue) return null;
  const doc = await ApiKeyModel.findOne({ _id: keyId, userId: userIdValue }).lean();
  return (doc as unknown as ApiKeyDoc | null) ?? null;
}

async function countActive(userId: string): Promise<number> {
  const id = toObjectId(userId);
  if (!id) return 0;
  // expiresAt is reserved for the future; when it is set the status check in
  // the resolver already rejects it, so counting non-revoked keys is correct.
  return ApiKeyModel.countDocuments({ userId: id, revokedAt: null });
}

class ApiKeyLimitError extends Error {}

function isTransactionUnsupported(error: unknown): boolean {
  const e = error as { code?: number; codeName?: string; message?: string };
  return (
    e?.code === 20 ||
    e?.codeName === "IllegalOperation" ||
    /Transaction numbers are only allowed/i.test(e?.message ?? "")
  );
}

// Atomically enforces the active-key limit (count + insert in one transaction)
// so two concurrent creates cannot both pass the check. Falls back to a plain
// check-then-create on standalone MongoDB deployments, which do not support
// transactions (local development only).
async function createWithLimit(
  data: { userId: string; name: string; prefix: string; hashedKey: string },
  maxActive: number,
): Promise<ApiKeyDoc | null> {
  const userId = toObjectId(data.userId);
  if (!userId) return null;

  const payload = {
    userId,
    name: data.name,
    prefix: data.prefix,
    hashedKey: data.hashedKey,
  };

  const session = await mongoose.startSession();
  try {
    let created: ApiKeyDoc | null = null;
    await session.withTransaction(async () => {
      const active = await ApiKeyModel.countDocuments({
        userId,
        revokedAt: null,
      }).session(session);
      if (active >= maxActive) throw new ApiKeyLimitError();
      const [doc] = await ApiKeyModel.create([payload], { session });
      created = doc.toObject() as unknown as ApiKeyDoc;
    });
    return created;
  } catch (error) {
    if (error instanceof ApiKeyLimitError) return null;
    if (!isTransactionUnsupported(error)) throw error;

    // Standalone MongoDB fallback (no transactions).
    const active = await ApiKeyModel.countDocuments({ userId, revokedAt: null });
    if (active >= maxActive) return null;
    const doc = await ApiKeyModel.create(payload);
    return doc.toObject() as unknown as ApiKeyDoc;
  } finally {
    await session.endSession();
  }
}

async function revoke(userId: string, id: string, revokedAt: Date): Promise<ApiKeyDoc | null> {
  const keyId = toObjectId(id);
  const userIdValue = toObjectId(userId);
  if (!keyId || !userIdValue) return null;
  const doc = await ApiKeyModel.findOneAndUpdate(
    { _id: keyId, userId: userIdValue, revokedAt: null },
    { $set: { revokedAt } },
    { new: true, lean: true },
  );
  return (doc as unknown as ApiKeyDoc | null) ?? null;
}

async function touchLastUsed(id: string, threshold: Date): Promise<void> {
  const keyId = toObjectId(id);
  if (!keyId) return;
  await ApiKeyModel.updateOne(
    {
      _id: keyId,
      $or: [{ lastUsedAt: null }, { lastUsedAt: { $lt: threshold } }],
    },
    { $set: { lastUsedAt: new Date() } },
  );
}

const apiKeyRepository = {
  create,
  findByPrefix,
  listByUser,
  findByIdForUser,
  countActive,
  createWithLimit,
  revoke,
  touchLastUsed,
};

export default apiKeyRepository;
