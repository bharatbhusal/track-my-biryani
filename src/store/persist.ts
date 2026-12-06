import type { PersistConfig } from "redux-persist";
import autoMergeLevel2 from "redux-persist/lib/stateReconciler/autoMergeLevel2";

import { draftKey, type DraftsState } from "@/store/slices/draftsSlice";
import { initialFiltersState, type FiltersByVariant } from "@/store/slices/filtersSlice";
import { initialPreferencesState, type PreferencesState } from "@/store/slices/preferencesSlice";
import storage from "@/store/storage";

export type PersistedStateV3 = {
  preferences: PreferencesState;
  filters: FiltersByVariant;
  drafts: DraftsState;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasLegacyFilterShape(filters: unknown): boolean {
  if (!isRecord(filters)) return true;

  return Object.values(filters).some((variant) => {
    if (!isRecord(variant) || !isRecord(variant.filterCriteria)) return false;
    return "bucketPreset" in variant.filterCriteria || "datePreset" in variant.filterCriteria;
  });
}

function normalizeFilters(filters: unknown): FiltersByVariant {
  if (hasLegacyFilterShape(filters)) return initialFiltersState;

  const merged = structuredClone(initialFiltersState) as Record<string, unknown>;
  const incoming = filters as Record<string, unknown>;
  for (const key of Object.keys(merged)) {
    if (isRecord(incoming[key])) merged[key] = incoming[key];
  }

  return merged as FiltersByVariant;
}

function normalizePreferences(ui: unknown): PreferencesState {
  if (!isRecord(ui)) return initialPreferencesState;

  return {
    locale: typeof ui.locale === "string" ? ui.locale : initialPreferencesState.locale,
    currency: typeof ui.currency === "string" ? ui.currency : initialPreferencesState.currency,
    timezone: typeof ui.timezone === "string" ? ui.timezone : initialPreferencesState.timezone,
    detectionCompleted:
      typeof ui.detectionCompleted === "boolean"
        ? ui.detectionCompleted
        : initialPreferencesState.detectionCompleted,
    dateRange: isRecord(ui.dateRange)
      ? (ui.dateRange as PreferencesState["dateRange"])
      : initialPreferencesState.dateRange,
  };
}

function normalizeDrafts(state: Record<string, unknown>, ui: unknown): DraftsState {
  const drafts: DraftsState = isRecord(state.drafts)
    ? (structuredClone(state.drafts) as DraftsState)
    : {};

  // ponytail: a half-typed expense from v2 lived in ui.draftExpense; move it
  // into the drafts map instead of dropping the user's input.
  if (isRecord(ui) && isRecord(ui.draftExpense)) {
    drafts[draftKey("expense")] = { values: ui.draftExpense, updatedAt: Date.now() };
  }

  return drafts;
}

export function migratePersistedState(state: unknown, version: number): PersistedStateV3 {
  if (!isRecord(state)) {
    return { preferences: initialPreferencesState, filters: initialFiltersState, drafts: {} };
  }

  if (version >= 3) return state as unknown as PersistedStateV3;

  return {
    preferences: normalizePreferences(state.ui),
    filters: normalizeFilters(state.filters),
    drafts: normalizeDrafts(state, state.ui),
  };
}

export function createPersistConfig<T>(): PersistConfig<T> {
  return {
    key: "root",
    storage,
    whitelist: ["preferences", "filters", "drafts"],
    stateReconciler: autoMergeLevel2 as PersistConfig<T>["stateReconciler"],
    version: 3,
    migrate: ((state: unknown, version: number) => {
      // redux-persist hands us config.version, not the version that was stored,
      // so read the real one off the persisted envelope.
      const storedVersion =
        isRecord(state) && isRecord(state._persist) && typeof state._persist.version === "number"
          ? state._persist.version
          : version;
      return Promise.resolve(migratePersistedState(state, storedVersion));
    }) as unknown as PersistConfig<T>["migrate"],
  };
}
