import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from "redux-persist";

import { api } from "@/lib/api";

import { createPersistConfig } from "./persist";
import { sessionListener } from "./session";

import uiReducer from "./slices/uiSlice";
import preferencesReducer from "./slices/preferencesSlice";
import filtersReducer from "./slices/filtersSlice";
import draftsReducer from "./slices/draftsSlice";

const rootReducer = combineReducers({
  ui: uiReducer,
  preferences: preferencesReducer,
  filters: filtersReducer,
  drafts: draftsReducer,
  [api.reducerPath]: api.reducer,
});

type RootReducerState = ReturnType<typeof rootReducer>;

const persistConfig = createPersistConfig<RootReducerState>();

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const makeStore = () =>
  configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        },
      })
        .prepend(sessionListener.middleware)
        .concat(api.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
