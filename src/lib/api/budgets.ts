import type {
  BudgetGroup,
  BudgetItem,
  CreateBudgetPayload,
  UpdateBudgetPayload,
} from "@/constants/types/budget.types";

import { api } from "./base";

export const budgetsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listBudgets: builder.query<BudgetGroup[], void>({
      query: () => ({ url: "/budgets" }),
      providesTags: ["Budget"],
    }),
    createBudget: builder.mutation<BudgetItem, CreateBudgetPayload>({
      query: (body) => ({ url: "/budgets", method: "POST", body }),
      invalidatesTags: ["Budget"],
    }),
    updateBudget: builder.mutation<BudgetItem, { id: string; data: UpdateBudgetPayload }>({
      query: ({ id, data }) => ({
        url: `/budgets/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Budget"],
    }),
    deleteBudget: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/budgets/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Budget"],
    }),
  }),
});

export const {
  useListBudgetsQuery,
  useCreateBudgetMutation,
  useUpdateBudgetMutation,
  useDeleteBudgetMutation,
} = budgetsApi;
