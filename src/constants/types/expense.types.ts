import type { PaginationMeta } from "@/constants/types/common.types";
import type { CurrencyCode } from "@/constants/currencies";

export type ExpenseLocation = {
  latitude: number;
  longitude: number;
  address?: string;
};

export type ExpenseEdit = {
  amount: number;
  notes?: string;
  timestamp: string;
};

export type ExpenseItem = {
  _id: string;
  title: string;
  amount: number;
  currency: string;
  amountPreferred?: number;
  preferredCurrency?: CurrencyCode;
  paidAt: string;
  categoryId: string;
  categoryColor?: string;
  categoryEmoji?: string;
  categoryName?: string;
  notes?: string;
  images: string[];
  location: ExpenseLocation;
  bucketId?: string;
  bucketName?: string;
  bucketEmoji?: string;
  userId?: string;
  posterName?: string;
  createdAt?: string;
  updatedAt?: string;
  edits?: ExpenseEdit[];
};

export type CategoryItem = {
  _id: string;
  name: string;
  color: string;
  emoji?: string;
  userId?: string;
  bucketId?: string;
};

export type ExpensesListPayload = PaginationMeta & {
  items: ExpenseItem[];
};

export type CreateExpensePayload = {
  title: string;
  amount: number;
  categoryId: string;
  bucketId: string;
  images: string[];
  location: ExpenseLocation;
  currency?: string;
  paidAt: string;
  notes?: string;
};
