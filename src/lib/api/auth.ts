import type {
  AuthUser,
  GoogleStartPayload,
  LoginPayload,
  ProfileUser,
  UpdateCredentialsPayload,
} from "@/constants/types/auth.types";

import { api } from "./base";

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<ProfileUser, void>({
      query: () => ({ url: "/auth/me" }),
      providesTags: ["Auth"],
    }),
    login: builder.mutation<AuthUser, LoginPayload>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      invalidatesTags: ["Auth"],
    }),
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      invalidatesTags: ["Auth"],
    }),
    startGoogle: builder.mutation<{ url: string }, GoogleStartPayload>({
      query: (body) => ({ url: "/auth/google/start", method: "POST", body }),
    }),
    unlinkGoogle: builder.mutation<{ linked: boolean }, void>({
      query: () => ({ url: "/auth/unlink", method: "POST" }),
      invalidatesTags: ["Auth"],
    }),
    updateCredentials: builder.mutation<{ updated: boolean }, UpdateCredentialsPayload>({
      query: (body) => ({ url: "/auth/credentials", method: "PATCH", body }),
      invalidatesTags: ["Auth"],
    }),
    checkUsername: builder.query<{ available: boolean }, string>({
      query: (username) => ({
        url: `/auth/check-username?username=${encodeURIComponent(username)}`,
      }),
    }),
  }),
});

export const {
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useStartGoogleMutation,
  useUnlinkGoogleMutation,
  useUpdateCredentialsMutation,
  useCheckUsernameQuery,
  useLazyCheckUsernameQuery,
} = authApi;
