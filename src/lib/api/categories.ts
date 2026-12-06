import type {
  CategoryBreakdownPoint,
  CategoryItem as CategoryAnalyticsItem,
  CategoryWithStats,
} from "@/constants/types/analytics.types";
import type { CategoryItem } from "@/constants/types/expense.types";
import type {
  CategoryFilterCriteria,
  CategorySearchRequest,
  ExpenseFilterCriteria,
  SearchResult,
  SortCriteria,
} from "@/constants/types/search.types";

import { api } from "./base";

type CategoryPayload = {
  name: string;
  color?: string;
  emoji?: string;
  bucketId: string;
};

export const categoriesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listCategoriesWithStats: builder.query<
      CategoryWithStats,
      { filterCriteria: CategoryFilterCriteria; sortCriteria?: SortCriteria }
    >({
      query: (body) => ({ url: "/categories/stats", method: "POST", body }),
      transformResponse: (payload?: CategoryWithStats): CategoryWithStats => ({
        items: payload?.items ?? [],
        stats: {
          ...payload?.stats,
          total: payload?.stats?.total ?? 0,
          count: payload?.stats?.count ?? 0,
          expenseCount: payload?.stats?.expenseCount ?? 0,
          min: payload?.stats?.min ?? 0,
          max: payload?.stats?.max ?? 0,
          avg: payload?.stats?.avg ?? 0,
        },
      }),
      providesTags: ["CategoryList"],
    }),
    getCategoryStats: builder.query<
      CategoryAnalyticsItem,
      { id: string; from: string; to: string }
    >({
      query: ({ id, from, to }) => ({
        url: `/categories/${encodeURIComponent(id)}/stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      }),
      providesTags: (_result, _error, { id }) => [{ type: "Category", id }],
    }),
    searchCategories: builder.query<SearchResult<CategoryItem>, CategorySearchRequest>({
      query: (body) => ({ url: "/categories/search", method: "POST", body }),
      providesTags: [{ type: "CategoryList", id: "SEARCH" }],
    }),
    getCategoryDistribution: builder.query<CategoryBreakdownPoint[], ExpenseFilterCriteria>({
      query: (filterCriteria) => ({
        url: "/categories/distribution",
        method: "POST",
        body: { filterCriteria },
      }),
    }),
    createCategory: builder.mutation<CategoryItem, CategoryPayload>({
      query: (body) => ({ url: "/categories", method: "POST", body }),
      invalidatesTags: ["CategoryList"],
    }),
    updateCategory: builder.mutation<
      CategoryAnalyticsItem,
      { id: string; payload: CategoryPayload }
    >({
      query: ({ id, payload }) => ({
        url: `/categories/${encodeURIComponent(id)}`,
        method: "PUT",
        body: payload,
      }),
      invalidatesTags: (_result, _error, { id }) => ["CategoryList", { type: "Category", id }],
    }),
    deleteCategory: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/categories/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["CategoryList"],
    }),
  }),
});

export const {
  useListCategoriesWithStatsQuery,
  useGetCategoryStatsQuery,
  useSearchCategoriesQuery,
  useLazySearchCategoriesQuery,
  useGetCategoryDistributionQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoriesApi;
