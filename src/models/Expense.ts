import { Schema, model, models, Types } from "mongoose";

const expenseSchema = new Schema(
  {
    userId: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    categoryId: {
      type: Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    bucketId: {
      type: Types.ObjectId,
      ref: "Bucket",
      required: true,
      index: true,
    },
    notes: { type: String },
    images: { type: [String], default: [] },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String },
    },
    currency: { type: String, default: "INR" },
    paidAt: {
      type: Date,
      required: true,
      index: true,
      default: Date.now,
    },
    edits: [
      {
        _id: false,
        amount: { type: Number, required: true },
        notes: { type: String },
        timestamp: { type: Date, required: true },
      },
    ],
  },
  { timestamps: true },
);

expenseSchema.index({ userId: 1, title: "text" });

export const ExpenseModel = models.Expense || model("Expense", expenseSchema);
