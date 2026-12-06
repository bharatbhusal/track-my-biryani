"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useLazyCheckUsernameQuery } from "@/lib/api/auth";
import { debounce } from "@/lib/utils";
import { USERNAME_MIN_LENGTH } from "@/constants/validation";

export type UsernameStatus = "idle" | "checking" | "available" | "taken";

type UseUsernameAvailabilityOptions = {
  value: string;
  /** Skip the check when the trimmed value equals this (e.g. the user's own current username). */
  exclude?: string;
  enabled?: boolean;
};

export function useUsernameAvailability({
  value,
  exclude,
  enabled = true,
}: UseUsernameAvailabilityOptions): UsernameStatus {
  const [status, setStatus] = useState<UsernameStatus>("idle");
  const [checkUsernameQuery] = useLazyCheckUsernameQuery();

  const checkUsername = useCallback(
    async (...args: unknown[]): Promise<void> => {
      const input = args[0] as string;
      const trimmed = input.trim();
      if (!enabled || !trimmed || trimmed.length < USERNAME_MIN_LENGTH || trimmed === exclude) {
        setStatus("idle");
        return;
      }
      setStatus("checking");
      try {
        const { available } = await checkUsernameQuery(trimmed).unwrap();
        setStatus(available ? "available" : "taken");
      } catch {
        setStatus("idle");
      }
    },
    [enabled, exclude, checkUsernameQuery],
  );

  const debouncedCheck = useMemo(() => debounce(checkUsername, 500), [checkUsername]);

  useEffect(() => {
    debouncedCheck(value);
  }, [value, debouncedCheck]);

  return status;
}
