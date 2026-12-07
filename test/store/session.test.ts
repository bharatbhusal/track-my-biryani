import { configureStore } from "@reduxjs/toolkit";
import { PURGE } from "redux-persist";
import { expect, it } from "vitest";

import filtersReducer from "@/store/slices/filtersSlice";
import preferencesReducer, {
  initialPreferencesState,
  setPreferences,
} from "@/store/slices/preferencesSlice";

import { sessionEnded, sessionListener } from "@/store/session";

it("resets persisted slices and requests a purge", () => {
  const actions: unknown[] = [];
  const capture = () => (next: (a: unknown) => unknown) => (action: unknown) => {
    actions.push(action);
    return next(action);
  };
  const store = configureStore({
    reducer: {
      filters: filtersReducer,
      preferences: preferencesReducer,
    },
    middleware: (gdm) => gdm().prepend(sessionListener.middleware, capture),
  });

  store.dispatch(setPreferences({ locale: "en-US", currency: "USD", timezone: "UTC" }));
  store.dispatch(sessionEnded());

  expect(store.getState().preferences).toEqual(initialPreferencesState);
  const purge = actions.find((action) => (action as { type?: string }).type === PURGE) as
    { result?: unknown } | undefined;
  // redux-persist's PURGE handler calls action.result(...); a bare action throws.
  expect(typeof purge?.result).toBe("function");
  expect(() => (purge?.result as () => void)()).not.toThrow();
});
