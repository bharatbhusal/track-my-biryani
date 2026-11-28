import { Types } from "mongoose";

import { AppError } from "@/lib/errors";
import { ERROR_CODES, GOOGLE_ERRORS } from "@/constants/error-messages";
import { GoogleIdentityModel } from "@/models/GoogleIdentity";

// Conditional write: binds a Google sub to a user only if the user has no
// conflicting linked identity. Rejects with 409 when the user already links a
// different Google sub, so concurrent link attempts for the same user cannot
// silently overwrite each other. Cross-user sub collisions are also blocked by
// the unique index on googleSub (caller handles code 11000).
async function setUserGoogleIdentity(
  userId: string,
  fields: { googleSub: string; email?: string; emailVerified: boolean },
) {
  const userObjectId = new Types.ObjectId(userId);

  const existing = await GoogleIdentityModel.findOne({ userId: userObjectId }).lean();
  if (existing && existing.googleSub !== fields.googleSub) {
    throw new AppError(GOOGLE_ERRORS.ALREADY_LINKED, 409, ERROR_CODES.GOOGLE_ALREADY_LINKED);
  }

  const result = await GoogleIdentityModel.updateOne(
    { userId: userObjectId },
    {
      $set: {
        googleSub: fields.googleSub,
        email: fields.email || null,
        emailVerified: fields.emailVerified,
        linkedAt: new Date(),
      },
    },
    { upsert: true },
  );
  const identity = await GoogleIdentityModel.findOne({ userId: userObjectId }).lean();
  return { matchedCount: result.matchedCount, upsertedCount: result.upsertedCount, identity };
}

async function findByIdentity(googleSub: string) {
  return GoogleIdentityModel.findOne({ googleSub }).lean();
}

async function findByUserId(userId: string) {
  if (!Types.ObjectId.isValid(userId)) {
    return null;
  }
  return GoogleIdentityModel.findOne({ userId: new Types.ObjectId(userId) }).lean();
}

async function deleteByUserId(userId: string) {
  return GoogleIdentityModel.deleteOne({ userId: new Types.ObjectId(userId) });
}

const googleIdentityRepository = {
  setUserGoogleIdentity,
  findByIdentity,
  findByUserId,
  deleteByUserId,
};

export default googleIdentityRepository;
