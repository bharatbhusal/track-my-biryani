import { Schema, model, models, Types } from "mongoose";

// Per-account API key for external clients. Only the hash of the secret is
// stored; the full key is shown once at creation. Records are never deleted:
// revocation is a soft `revokedAt` marker so the key keeps working as a
// disabled row and can still be listed.
const apiKeySchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    prefix: { type: String, required: true, unique: true },
    hashedKey: { type: String, required: true, select: false },
    // Reserved for future granular permissions; unset means full access.
    scopes: { type: [String], default: undefined },
    lastUsedAt: { type: Date },
    // Reserved for future expiry; unset means never expires.
    expiresAt: { type: Date },
    revokedAt: { type: Date },
  },
  { timestamps: true },
);

apiKeySchema.index({ userId: 1, createdAt: -1 });

export const ApiKeyModel = models.ApiKey || model("ApiKey", apiKeySchema);
