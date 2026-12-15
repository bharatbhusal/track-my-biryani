import type { PersistConfig } from "redux-persist";
import autoMergeLevel2 from "redux-persist/lib/stateReconciler/autoMergeLevel2";

import { isSupportedCurrency, type CurrencyCode } from "@/constants/currencies";
import { initialFiltersState, type FiltersByVariant } from "@/store/slices/filtersSlice";
import { initialPreferencesState, type PreferencesState } from "@/store/slices/preferencesSlice";
import storage from "@/store/storage";

export type PersistedStateV3 = {
  preferences: PreferencesState;
  filters: FiltersByVariant;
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
    currency: isSupportedCurrency(ui.currency as string)
      ? (ui.currency as CurrencyCode)
      : initialPreferencesState.currency,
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

export function migratePersistedState(state: unknown, version: number): PersistedStateV3 {
  if (!isRecord(state)) {
    return { preferences: initialPreferencesState, filters: initialFiltersState };
  }

  if (version >= 3) return state as unknown as PersistedStateV3;

  return {
    preferences: normalizePreferences(state.ui),
    filters: normalizeFilters(state.filters),
  };
}

export function createPersistConfig<T>(): PersistConfig<T> {
  return {
    key: "root",
    storage,
    whitelist: ["preferences", "filters"],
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
