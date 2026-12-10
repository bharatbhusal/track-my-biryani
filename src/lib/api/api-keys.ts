import type {
  ApiKeySummary,
  CreateApiKeyPayload,
  CreateApiKeyResult,
} from "@/constants/types/api-key.types";

import { api } from "./base";

export const apiKeysApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listApiKeys: builder.query<ApiKeySummary[], void>({
      query: () => ({ url: "/auth/api-keys" }),
      providesTags: ["ApiKey"],
    }),
    createApiKey: builder.mutation<CreateApiKeyResult, CreateApiKeyPayload>({
      query: (body) => ({ url: "/auth/api-keys", method: "POST", body }),
      invalidatesTags: ["ApiKey"],
    }),
    revokeApiKey: builder.mutation<ApiKeySummary, string>({
      query: (id) => ({ url: `/auth/api-keys/${id}/revoke`, method: "POST" }),
      invalidatesTags: ["ApiKey"],
    }),
  }),
});

export const { useListApiKeysQuery, useCreateApiKeyMutation, useRevokeApiKeyMutation } = apiKeysApi;
