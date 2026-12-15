import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { CurrencyCode } from "@/constants/currencies";
import { DEFAULT_GLOBAL_RANGE, type GlobalDateRange } from "@/lib/date-range";

export type PreferencesState = {
  locale: string;
  currency: CurrencyCode;
  timezone: string;
  detectionCompleted: boolean;
  dateRange: GlobalDateRange;
};

export const initialPreferencesState: PreferencesState = {
  locale: "en-IN",
  currency: "INR",
  timezone: "Asia/Kolkata",
  detectionCompleted: false,
  dateRange: DEFAULT_GLOBAL_RANGE,
};

// ponytail: user-visible preferences live here and are the only ui-adjacent
// state persisted; everything transient stays in uiSlice.
const preferencesSlice = createSlice({
  name: "preferences",
  initialState: initialPreferencesState,
  reducers: {
    setPreferences(
      state,
      action: PayloadAction<{
        locale: string;
        currency: CurrencyCode;
        timezone: string;
        detectionCompleted?: boolean;
      }>,
    ) {
      state.locale = action.payload.locale;
      state.currency = action.payload.currency;
      state.timezone = action.payload.timezone;
      state.detectionCompleted = action.payload.detectionCompleted ?? true;
    },
    setCurrency(state, action: PayloadAction<CurrencyCode>) {
      state.currency = action.payload;
    },
    setDateRange(state, action: PayloadAction<GlobalDateRange>) {
      state.dateRange = action.payload;
    },
    resetPreferences() {
      return initialPreferencesState;
    },
  },
});

export const { setPreferences, setCurrency, setDateRange, resetPreferences } =
  preferencesSlice.actions;
export default preferencesSlice.reducer;
