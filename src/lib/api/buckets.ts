import type {
  BucketDetail,
  BucketPreview,
  BucketSummary,
  IncomingRequestsGroup,
} from "@/constants/types/bucket.types";
import type {
  BucketSearchRequest,
  ExpenseFilterCriteria,
  SearchResult,
} from "@/constants/types/search.types";

import { api } from "./base";

const ALL_BUCKETS_REQUEST: BucketSearchRequest = {
  filterCriteria: { date: { preset: "THIS_MONTH" } },
  sortCriteria: { field: "createdAt", direction: "DESC" },
  pagination: { page: 1, pageSize: 100 },
};

export const bucketsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listBuckets: builder.query<BucketSummary[], void>({
      query: () => ({ url: "/buckets/search", method: "POST", body: ALL_BUCKETS_REQUEST }),
      transformResponse: (result: SearchResult<BucketSummary>) => result.items,
      providesTags: (result) => [
        "BucketList",
        ...(result?.map((bucket) => ({ type: "Bucket" as const, id: bucket._id })) ?? []),
      ],
    }),
    searchBuckets: builder.query<SearchResult<BucketSummary>, BucketSearchRequest>({
      query: (body) => ({ url: "/buckets/search", method: "POST", body }),
      providesTags: [{ type: "BucketList", id: "SEARCH" }],
    }),
    getBucketStats: builder.query<
      BucketDetail,
      { id: string; filterCriteria?: ExpenseFilterCriteria }
    >({
      query: ({ id, filterCriteria }) => ({
        url: `/buckets/${encodeURIComponent(id)}/stats`,
        method: "POST",
        body: { filterCriteria },
      }),
      providesTags: (_result, _error, { id }) => [{ type: "Bucket", id }],
    }),
    getIncomingRequests: builder.query<IncomingRequestsGroup[], void>({
      query: () => ({ url: "/buckets/requests" }),
      providesTags: ["BucketRequest"],
    }),
    getBucketPreview: builder.query<BucketPreview, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}/preview` }),
      providesTags: (_result, _error, id) => [{ type: "Bucket", id }],
    }),
    createBucket: builder.mutation<BucketDetail, { name: string; icon?: string }>({
      query: (body) => ({ url: "/buckets", method: "POST", body }),
      invalidatesTags: ["BucketList"],
    }),
    updateBucket: builder.mutation<BucketDetail, { id: string; name: string; icon?: string }>({
      query: ({ id, ...body }) => ({
        url: `/buckets/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: "Bucket", id }, "BucketList"],
    }),
    deleteBucket: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["BucketList"],
    }),
    inviteUser: builder.mutation<BucketDetail, { id: string; username: string }>({
      query: ({ id, username }) => ({
        url: `/buckets/${encodeURIComponent(id)}/invite`,
        method: "POST",
        body: { username },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: "Bucket", id }, "BucketList"],
    }),
    acceptInvite: builder.mutation<BucketDetail, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}/accept`, method: "POST" }),
      invalidatesTags: ["BucketList"],
    }),
    declineInvite: builder.mutation<BucketSummary, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}/decline`, method: "POST" }),
      invalidatesTags: ["BucketList"],
    }),
    leaveBucket: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}/leave`, method: "POST" }),
      invalidatesTags: ["BucketList"],
    }),
    revokeInvite: builder.mutation<BucketDetail, { id: string; userId: string }>({
      query: ({ id, userId }) => ({
        url: `/buckets/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: "Bucket", id }, "BucketList"],
    }),
    acceptRequest: builder.mutation<BucketDetail, { id: string; userId: string }>({
      query: ({ id, userId }) => ({
        url: `/buckets/${encodeURIComponent(id)}/requests/${encodeURIComponent(userId)}/accept`,
        method: "POST",
      }),
      invalidatesTags: ["BucketRequest", "BucketList"],
    }),
    declineRequest: builder.mutation<BucketDetail, { id: string; userId: string }>({
      query: ({ id, userId }) => ({
        url: `/buckets/${encodeURIComponent(id)}/requests/${encodeURIComponent(userId)}/decline`,
        method: "POST",
      }),
      invalidatesTags: ["BucketRequest", "BucketList"],
    }),
    requestToJoin: builder.mutation<BucketPreview, string>({
      query: (id) => ({ url: `/buckets/${encodeURIComponent(id)}/request`, method: "POST" }),
    }),
  }),
});

export const {
  useListBucketsQuery,
  useSearchBucketsQuery,
  useGetBucketStatsQuery,
  useLazyGetBucketStatsQuery,
  useGetIncomingRequestsQuery,
  useGetBucketPreviewQuery,
  useCreateBucketMutation,
  useUpdateBucketMutation,
  useDeleteBucketMutation,
  useInviteUserMutation,
  useAcceptInviteMutation,
  useDeclineInviteMutation,
  useLeaveBucketMutation,
  useRevokeInviteMutation,
  useAcceptRequestMutation,
  useDeclineRequestMutation,
  useRequestToJoinMutation,
} = bucketsApi;

// One cached request feeds both derived views, so the accepted and pending
// lists can never disagree with each other.
export function useAllBuckets() {
  const { data, ...rest } = useListBucketsQuery();
  return { ...rest, buckets: (data ?? []).filter((bucket) => bucket.status === "accepted") };
}

export function useInvitations() {
  const { data, ...rest } = useListBucketsQuery();
  return {
    ...rest,
    invitations: (data ?? []).filter((bucket) => bucket.status === "pending"),
  };
}
