import { useGetMeQuery } from "@/lib/api/auth";
import type { AuthUser } from "@/constants/types/auth.types";

/** The signed-in user from the shared `getMe` query, or undefined when logged out. */
export function useCurrentUser(): AuthUser | undefined {
  return useGetMeQuery().data;
}
