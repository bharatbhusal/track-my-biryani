import { expect, it } from "vitest";

import reducer, { resetPreferences, setDateRange } from "@/store/slices/preferencesSlice";

it("resets to the initial preferences", () => {
  const changed = reducer(undefined, setDateRange({ preset: "year", offset: 1 }));

  expect(changed.dateRange).toEqual({ preset: "year", offset: 1 });
  expect(reducer(changed, resetPreferences()).dateRange).toEqual({ preset: "month", offset: 0 });
});
