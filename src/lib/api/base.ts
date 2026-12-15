import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";

import { ApiClientError, apiRequest } from "@/lib/api/client";

export type ApiRequestArgs = {
  url: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
};

export type ApiBaseQueryError = {
  status: number | "FETCH_ERROR";
  data: { message: string; code?: string };
};

export function toBaseQueryError(error: unknown): ApiBaseQueryError {
  if (error instanceof ApiClientError) {
    return { status: error.status, data: { message: error.message, code: error.code } };
  }

  return {
    status: "FETCH_ERROR",
    data: { message: error instanceof Error ? error.message : "Network error" },
  };
}

const baseQuery: BaseQueryFn<ApiRequestArgs, unknown, ApiBaseQueryError> = async (args, api) => {
  try {
    const data = await apiRequest(args.url, {
      method: args.method,
      body: args.body,
      headers: args.headers,
      signal: api.signal,
    });
    return { data };
  } catch (error) {
    return { error: toBaseQueryError(error) };
  }
};

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "Auth",
    "ApiKey",
    "Expense",
    "ExpenseList",
    "ExpenseStats",
    "Category",
    "CategoryList",
    "Bucket",
    "BucketList",
    "BucketRequest",
    "Budget",
    "Preferences",
    "AuditLog",
    "Upload",
  ],
  endpoints: () => ({}),
});
