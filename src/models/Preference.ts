import { Schema, model, models, Types } from "mongoose";

import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from "@/constants/currencies";

const preferenceSchema = new Schema(
  {
    userId: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    currency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      default: DEFAULT_CURRENCY,
    },
  },
  { timestamps: true },
);

export const PreferenceModel = models.Preference || model("Preference", preferenceSchema);
