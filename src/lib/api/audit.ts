import type { AuditSearchRequest, SearchResult } from "@/constants/types/search.types";

import { api } from "./base";

export type AuditLogItem = {
  _id: string;
  action: string;
  entity: string;
  entityId?: string;
  note?: string;
  actorId?: string;
  actorName?: string;
  actorUsername?: string;
  bucketId?: string;
  bucketName?: string;
  bucketIcon?: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
};

export type AuditLogsListPayload = {
  items: AuditLogItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type AuditLogListQuery = {
  page?: number;
  limit?: number;
  sortBy?: "timestamp" | "action" | "entity";
  order?: "asc" | "desc";
};

export const auditApi = api.injectEndpoints({
  endpoints: (builder) => ({
    searchLogs: builder.query<SearchResult<AuditLogItem>, AuditSearchRequest>({
      query: (body) => ({ url: "/audit/search", method: "POST", body }),
      providesTags: ["AuditLog"],
    }),
  }),
});

export const { useSearchLogsQuery } = auditApi;
