import { expect, it } from "vitest";

import reducer, {
  clearDraft,
  clearDraftsByPrefix,
  draftKey,
  saveDraft,
} from "@/store/slices/draftsSlice";

it("saves and overwrites a draft by key", () => {
  let state = reducer(undefined, saveDraft({ key: draftKey("expense"), values: { title: "a" } }));
  state = reducer(state, saveDraft({ key: draftKey("expense"), values: { title: "b" } }));

  expect(state[draftKey("expense")].values).toEqual({ title: "b" });
});

it("clears by prefix without touching other entities", () => {
  let state = reducer(undefined, saveDraft({ key: "expense:1", values: {} }));
  state = reducer(state, saveDraft({ key: "expense:2", values: {} }));
  state = reducer(state, saveDraft({ key: "budget:new", values: {} }));
  state = reducer(state, clearDraftsByPrefix("expense:"));

  expect(Object.keys(state)).toEqual(["budget:new"]);
});

it("clears one draft", () => {
  const state = reducer({ "expense:1": { values: {}, updatedAt: 1 } }, clearDraft("expense:1"));

  expect(state).toEqual({});
});
