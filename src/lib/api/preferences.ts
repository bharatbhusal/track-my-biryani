import type { CurrencyCode } from "@/constants/currencies";

import { api } from "./base";

export type PreferencesPayload = { currency: CurrencyCode };

export const preferencesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPreferences: builder.query<PreferencesPayload, void>({
      query: () => ({ url: "/preferences" }),
      providesTags: ["Preferences"],
    }),
    getRates: builder.query<{ rates: Record<string, number> }, void>({
      query: () => ({ url: "/rates" }),
    }),
    updatePreferences: builder.mutation<PreferencesPayload, PreferencesPayload>({
      query: (body) => ({ url: "/preferences", method: "PATCH", body }),
      // A currency change re-expresses every money value in the app.
      invalidatesTags: [
        "Auth",
        "Preferences",
        "Expense",
        "ExpenseList",
        "ExpenseStats",
        "Category",
        "CategoryList",
        "Bucket",
        "BucketList",
        "Budget",
      ],
    }),
  }),
});

export const { useGetPreferencesQuery, useGetRatesQuery, useUpdatePreferencesMutation } =
  preferencesApi;
