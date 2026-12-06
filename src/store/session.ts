import { createAction, createListenerMiddleware, type UnknownAction } from "@reduxjs/toolkit";
import { PURGE } from "redux-persist";

import { api } from "@/lib/api";
import { authApi } from "@/lib/api/auth";
import { clearAllDrafts } from "@/store/slices/draftsSlice";
import { clearAllVariants } from "@/store/slices/filtersSlice";
import { resetPreferences } from "@/store/slices/preferencesSlice";

export const sessionEnded = createAction("session/ended");

export const sessionListener = createListenerMiddleware();

function endSession(dispatch: (action: UnknownAction) => unknown) {
  dispatch(api.util.resetApiState());
  dispatch(clearAllVariants());
  dispatch(clearAllDrafts());
  dispatch(resetPreferences());
  // redux-persist's PURGE handler calls action.result(...), so a bare action throws.
  dispatch({ type: PURGE, result: () => undefined });
}

// ponytail: logout ends the whole client session in one place: drop the RTK
// Query cache, reset persisted slices and purge redux-persist storage. The
// PURGE is what stops the old state coming back on the next rehydrate.
sessionListener.startListening({
  actionCreator: sessionEnded,
  effect: (_action, listenerApi) => endSession(listenerApi.dispatch),
});

sessionListener.startListening({
  matcher: authApi.endpoints.logout.matchFulfilled,
  effect: (_action, listenerApi) => endSession(listenerApi.dispatch),
});
