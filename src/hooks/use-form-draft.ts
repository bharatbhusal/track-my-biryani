"use client";

import { useCallback, useEffect, useRef } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearDraft, saveDraft, selectDraft } from "@/store/slices/draftsSlice";

type UseFormDraftOptions = {
  debounceMs?: number;
  /** Arm saving only once the form is actually dirty (e.g. react-hook-form's isDirty). */
  enabled?: boolean;
};

/**
 * Keeps one form's values in the persisted drafts slice.
 *
 * - restores an existing draft once per key (after `key` becomes non-null)
 * - saves on change, debounced, once `enabled`
 * - `clearDraft()` on success or explicit cancel; a failed submit leaves it
 *
 * `hasDraft` is available during render so a form can skip its own
 * server-value reset while a draft is waiting to be restored.
 */
export function useFormDraft<T>(
  key: string | null,
  values: T,
  onRestore: (values: T) => void,
  { debounceMs = 400, enabled = true }: UseFormDraftOptions = {},
): { clearDraft: () => void; saveNow: () => void; hasDraft: boolean } {
  const dispatch = useAppDispatch();
  const draft = useAppSelector((state) => (key ? selectDraft(key)(state) : undefined));

  const onRestoreRef = useRef(onRestore);
  const restoredFor = useRef<string | null>(null);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    onRestoreRef.current = onRestore;
  }, [onRestore]);

  // A new form identity starts its restore/save lifecycle from scratch.
  useEffect(() => {
    restoredFor.current = null;
    skipFirstSave.current = true;
  }, [key]);

  useEffect(() => {
    if (!key || !draft || restoredFor.current === key) return;
    restoredFor.current = key;
    onRestoreRef.current(draft.values as T);
  }, [key, draft]);

  useEffect(() => {
    // Consume the skip on the very first run, even while disabled: otherwise
    // the first user edit (often just the date) is the one that gets skipped.
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    if (!key || !enabled) return;

    const timer = setTimeout(() => {
      dispatch(saveDraft({ key, values }));
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [key, values, enabled, debounceMs, dispatch]);

  const clear = useCallback(() => {
    if (key) dispatch(clearDraft(key));
  }, [key, dispatch]);

  // Flush the pending debounce before a submit so a failed request still has
  // the latest values (including bucket, category and date) to restore.
  const saveNow = useCallback(() => {
    if (key) dispatch(saveDraft({ key, values }));
  }, [key, values, dispatch]);

  return { clearDraft: clear, saveNow, hasDraft: Boolean(draft) };
}
