import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type UIState = {
  quickAddOpen: boolean;
};

const initialState: UIState = {
  quickAddOpen: false,
};

// ponytail: ephemeral UI only. Persisted preferences live in preferencesSlice;
// they do not belong in this in-memory slice.
const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setQuickAddOpen(state, action: PayloadAction<boolean>) {
      state.quickAddOpen = action.payload;
    },
  },
});

export const { setQuickAddOpen } = uiSlice.actions;
export default uiSlice.reducer;
