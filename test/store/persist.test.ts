import { PERSIST, persistReducer } from "redux-persist";
import { expect, it } from "vitest";

import { initialFiltersState } from "@/store/slices/filtersSlice";
import { initialPreferencesState } from "@/store/slices/preferencesSlice";

import { createPersistConfig, migratePersistedState } from "@/store/persist";

const legacyV2 = {
  auth: { user: { id: "u1" } },
  ui: {
    locale: "en-US",
    currency: "USD",
    timezone: "UTC",
    quickAddOpen: true,
    draftExpense: { title: "kept" },
  },
  expenses: { items: [{ _id: "e1" }], loading: true },
  categories: { itemsWithStats: { items: [] } },
  buckets: { buckets: [] },
  budgets: { groups: [] },
  filters: initialFiltersState,
  _persist: { version: 2 },
};

it("keeps preferences, filters and the in-flight draft only", () => {
  const out = migratePersistedState(legacyV2, 2);

  expect(out.preferences).toMatchObject({ locale: "en-US", currency: "USD", timezone: "UTC" });
  expect(out.filters).toEqual(initialFiltersState);
  expect(out.drafts["expense:new"].values).toEqual({ title: "kept" });
  expect(out).not.toHaveProperty("auth");
  expect(out).not.toHaveProperty("expenses");
  expect(out).not.toHaveProperty("ui");
});

it("falls back to initial filters when the stored shape is legacy", () => {
  const out = migratePersistedState(
    { filters: { expenses: { filterCriteria: { bucketPreset: "ALL" } } } },
    2,
  );

  expect(out.filters).toEqual(initialFiltersState);
});

it("migrates v2 state through redux-persist's rehydrate path", async () => {
  const baseState = {
    preferences: initialPreferencesState,
    filters: initialFiltersState,
    drafts: {},
  };
  const baseReducer = (state = baseState) => state;
  const config = {
    ...createPersistConfig<typeof baseState>(),
    getStoredState: async () => legacyV2,
  };
  const reducer = persistReducer(config as never, baseReducer as never);

  let rehydrated: unknown;
  reducer(
    undefined as never,
    {
      type: PERSIST,
      register: () => {},
      rehydrate: (_key: string, payload: unknown) => {
        rehydrated = payload;
      },
    } as never,
  );
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(rehydrated).toMatchObject({
    preferences: { locale: "en-US", currency: "USD", timezone: "UTC" },
    drafts: { "expense:new": { values: { title: "kept" } } },
  });
  expect(rehydrated).not.toHaveProperty("auth");
  expect(rehydrated).not.toHaveProperty("expenses");
  expect(rehydrated).not.toHaveProperty("ui");
});
