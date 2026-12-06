import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type DraftEntry<T = unknown> = {
  values: T;
  updatedAt: number;
};

export type DraftsState = Record<string, DraftEntry>;

export type DraftEntity = "expense" | "category" | "bucket" | "budget";

export function draftKey(entity: DraftEntity, id?: string): string {
  return `${entity}:${id ?? "new"}`;
}

const initialState: DraftsState = {};

// ponytail: one entry per form instance, keyed by entity and id. Forms save on
// change, clear on success or explicit cancel, and leave the entry alone on
// failure so the user's input survives a reload.
const draftsSlice = createSlice({
  name: "drafts",
  initialState,
  reducers: {
    saveDraft: {
      reducer(state, action: PayloadAction<{ key: string; entry: DraftEntry }>) {
        state[action.payload.key] = action.payload.entry;
      },
      prepare({ key, values }: { key: string; values: unknown }) {
        return { payload: { key, entry: { values, updatedAt: Date.now() } } };
      },
    },
    clearDraft(state, action: PayloadAction<string>) {
      delete state[action.payload];
    },
    clearDraftsByPrefix(state, action: PayloadAction<string>) {
      for (const key of Object.keys(state)) {
        if (key.startsWith(action.payload)) delete state[key];
      }
    },
    clearAllDrafts() {
      return initialState;
    },
  },
});

export const { saveDraft, clearDraft, clearDraftsByPrefix, clearAllDrafts } = draftsSlice.actions;

export const selectDraft = (key: string) => (state: { drafts: DraftsState }) => state.drafts[key];

export default draftsSlice.reducer;
