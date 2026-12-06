"use client";

import type { ReactNode } from "react";

import { useGetMeQuery } from "@/lib/api/auth";

// ponytail: one subscription at the app root keeps the session query warm so
// pages can read useCurrentUser() without each fetching on its own.
export function SessionBootstrap({ children }: { children: ReactNode }) {
  useGetMeQuery();
  return <>{children}</>;
}
