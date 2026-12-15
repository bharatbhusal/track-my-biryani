import { Types } from "mongoose";

import type { CurrencyCode } from "@/constants/currencies";
import { PreferenceModel } from "@/models/Preference";

export type PreferenceDoc = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  currency: CurrencyCode;
  createdAt?: Date;
  updatedAt?: Date;
};

async function findByUserId(userId: string): Promise<PreferenceDoc | null> {
  if (!Types.ObjectId.isValid(userId)) return null;

  const doc = await PreferenceModel.findOne({ userId: new Types.ObjectId(userId) }).lean();
  return (doc as unknown as PreferenceDoc | null) ?? null;
}

async function upsertCurrency(userId: string, currency: CurrencyCode): Promise<CurrencyCode> {
  const doc = await PreferenceModel.findOneAndUpdate(
    { userId: new Types.ObjectId(userId) },
    { $set: { currency } },
    { new: true, upsert: true, lean: true },
  );

  return (doc as unknown as PreferenceDoc).currency;
}

const preferenceRepository = {
  findByUserId,
  upsertCurrency,
};

export default preferenceRepository;
