import type { WebStorage } from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";

// redux-persist probes `self.localStorage` at import time. During SSR `self` is
// undefined, so it logs an error and silently falls back to noop storage. Use a
// noop storage on the server and real localStorage only in the browser so the
// probe never runs where it cannot succeed.
const createNoopStorage = (): WebStorage => ({
  getItem: () => Promise.resolve(null),
  setItem: () => Promise.resolve(),
  removeItem: () => Promise.resolve(),
});

const storage: WebStorage =
  typeof window === "undefined" ? createNoopStorage() : createWebStorage("local");

export default storage;
