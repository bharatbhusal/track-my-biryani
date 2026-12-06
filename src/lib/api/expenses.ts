import type {
  ChartData,
  DashboardCard,
  DistributionPoint,
  ExpenseContribution,
} from "@/constants/types/analytics.types";
import type { CreateExpensePayload, ExpenseItem } from "@/constants/types/expense.types";
import type {
  DistributionDimension,
  ExpenseFilterCriteria,
  ExpenseSearchRequest,
  SearchResult,
} from "@/constants/types/search.types";

import { api } from "./base";

export const expensesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    searchExpenses: builder.query<SearchResult<ExpenseItem>, ExpenseSearchRequest>({
      query: (body) => ({ url: "/expenses/search", method: "POST", body }),
      providesTags: (result) => [
        { type: "ExpenseList", id: "SEARCH" },
        ...(result?.items.map((expense) => ({ type: "Expense" as const, id: expense._id })) ?? []),
      ],
    }),
    getExpense: builder.query<ExpenseItem, string>({
      query: (id) => ({ url: `/expenses/${encodeURIComponent(id)}` }),
      providesTags: (_result, _error, id) => [{ type: "Expense", id }],
    }),
    getExpenseContribution: builder.query<
      ExpenseContribution,
      { id: string; from?: string; to?: string }
    >({
      query: ({ id, from, to }) => {
        const params = new URLSearchParams();
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        const qs = params.toString();
        return {
          url: `/expenses/${encodeURIComponent(id)}/contribution${qs ? `?${qs}` : ""}`,
        };
      },
      providesTags: (_result, _error, { id }) => [{ type: "Expense", id }],
    }),
    createExpense: builder.mutation<ExpenseItem, CreateExpensePayload>({
      query: (body) => ({ url: "/expenses", method: "POST", body }),
      invalidatesTags: ["ExpenseList", "ExpenseStats"],
    }),
    updateExpense: builder.mutation<
      ExpenseItem,
      { id: string; payload: Partial<CreateExpensePayload> }
    >({
      query: ({ id, payload }) => ({
        url: `/expenses/${encodeURIComponent(id)}`,
        method: "PUT",
        body: payload,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Expense", id },
        "ExpenseList",
        "ExpenseStats",
      ],
    }),
    deleteExpense: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/expenses/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["ExpenseList", "ExpenseStats"],
    }),
    getOverviewStats: builder.query<DashboardCard[], ExpenseFilterCriteria>({
      query: (filterCriteria) => ({
        url: "/expenses/overview",
        method: "POST",
        body: { filterCriteria },
      }),
      providesTags: ["ExpenseStats"],
    }),
    getChartData: builder.query<ChartData, ExpenseFilterCriteria>({
      query: (filterCriteria) => ({
        url: "/expenses/chart",
        method: "POST",
        body: { filterCriteria },
      }),
      providesTags: ["ExpenseStats"],
    }),
    getDistribution: builder.query<
      DistributionPoint[],
      { dimension: DistributionDimension; filterCriteria: ExpenseFilterCriteria }
    >({
      query: (body) => ({ url: "/expenses/distribution", method: "POST", body }),
      providesTags: ["ExpenseStats"],
    }),
  }),
});

export const {
  useSearchExpensesQuery,
  useLazySearchExpensesQuery,
  useGetExpenseQuery,
  useGetExpenseContributionQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
  useGetOverviewStatsQuery,
  useGetChartDataQuery,
  useGetDistributionQuery,
} = expensesApi;
