import type { UploadSignaturePayload } from "@/constants/types/upload.types";

import { api } from "./base";

export const uploadsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSignature: builder.query<UploadSignaturePayload, string | undefined>({
      query: (publicId) => ({
        url: `/uploads/signature${publicId ? `?publicId=${encodeURIComponent(publicId)}` : ""}`,
      }),
    }),
  }),
});

export const { useLazyGetSignatureQuery } = uploadsApi;
