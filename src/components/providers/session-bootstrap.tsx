"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import { useGetMeQuery } from "@/lib/api/auth";
import { useAppDispatch } from "@/store/hooks";
import { setCurrency } from "@/store/slices/preferencesSlice";

// ponytail: one subscription at the app root keeps the session query warm so
// pages can read useCurrentUser() without each fetching on its own.
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const { data } = useGetMeQuery();

  useEffect(() => {
    if (data) dispatch(setCurrency(data.currency));
  }, [data, dispatch]);

  return <>{children}</>;
}
