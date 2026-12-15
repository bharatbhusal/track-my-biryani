# SSR Migration Plan

Goal: move first renders of the authenticated app to the server so Vercel Hobby stops paying the
"empty HTML → JS → fetch → render" cost on every visit, while keeping filter/sort/pagination changes
client-side (API/CSR) after the first paint.

This document is based on static analysis of the code at `feat/ssr-migration` (no `node_modules` in
the worktree, so nothing was built or run).

---

## TL;DR

1. **Nothing in the app is currently server-rendered in a useful way.** Every page is wrapped by
   `AppProvider` → `PersistGate` in `src/app/layout.tsx`, and `PersistGate` renders its `loading`
   prop (`null`) until redux-persist rehydrates. Rehydration only happens in the browser. So the
   server HTML for the whole tree (even the public landing page) is effectively empty and the
   client renders everything after JS loads.
2. The pages themselves are already Server Components (except `/logs`). The real blocker is not
   the pages, it is the provider tree plus the fact that every view gets its data from RTK Query
   hooks that need the client store.
3. The store is **not** a server-side singleton: `makeStore()` runs inside `AppProvider`'s
   `useMemo`, so each request/mount gets its own store. `api` is a module singleton but stateless.
   The one shared mutable piece is `sessionListener` (created at module scope).
4. Server data access is easy: every page can `getAuthPayload()` + `connectToDatabase()` and call the
   same services the API routes call (`expenseService`, `bucketService`, …). Profile already does
   exactly this. No internal HTTP hop is needed.
5. Highest-value, lowest-risk order: (P0) unblock SSR in the provider, (P1) detail pages
   `/expenses/[id]`, `/categories/[id]`, `/buckets/[id]`, then `/budgets` and `/dashboard`,
   (P2) lists and `/logs`, (P3) forms.

---

## 1. Current architecture

- Next.js 16 App Router monolith. UI pages and `/api/*` route handlers are in the same deployment.
- Auth is a JWT in an httpOnly cookie (`tmb_auth`), read through `src/lib/auth.ts`.
- `src/proxy.ts` (Next 16's replacement for `middleware.ts`) does a cheap token-expiry check and
  redirects unauthenticated visitors away from protected paths.
- Server state lives in RTK Query (`src/lib/api/*`). `preferences` and `filters` persist to
  localStorage via redux-persist. All page views are client components that read filters from Redux
  and call RTK Query hooks.
- Data access is layered: route handler → controller → service → repository → Mongoose model.
  Services take a `userId` (or an auth object) and plain request bodies, so they are directly
  callable from Server Components.

### File counts

- 15 pages under `src/app/(main)` plus the public `/`, `/unauthorized`, `not-found`, `error`.
- 44 API route files (`route.ts`), 42 of which call `connectToDatabase()` first.
- 1 root `layout.tsx`, 1 `(main)` layout, 1 `expenses` layout.
- 13 `loading.tsx` files and 1 `error.tsx` (root, client).

---

## 2. Full `src/app` inventory

All `loading.tsx` files are Server Components (no `"use client"`), as are the layouts and every
`page.tsx` except `/logs`.

| Path                                            | Kind       | Directive  |
| ----------------------------------------------- | ---------- | ---------- |
| `app/layout.tsx`                                | layout     | server     |
| `app/page.tsx` (landing)                         | page       | server     |
| `app/error.tsx`                                 | error      | **client** |
| `app/not-found.tsx`                             | not-found  | server     |
| `app/robots.ts`, `app/sitemap.ts`                | metadata   | server     |
| `(main)/layout.tsx`                             | layout     | server     |
| `(main)/dashboard/page.tsx`                     | page       | server     |
| `(main)/dashboard/loading.tsx`                  | loading    | server     |
| `(main)/expenses/layout.tsx`                    | layout     | server     |
| `(main)/expenses/loading.tsx`                   | loading    | server     |
| `(main)/expenses/new/page.tsx`                  | page       | server     |
| `(main)/expenses/[id]/page.tsx`                 | page       | server     |
| `(main)/expenses/[id]/loading.tsx`              | loading    | server     |
| `(main)/expenses/[id]/edit/page.tsx`            | page       | server     |
| `(main)/expenses/[id]/edit/loading.tsx`         | loading    | server     |
| `(main)/categories/page.tsx`                   | page       | server     |
| `(main)/categories/loading.tsx`                 | loading    | server     |
| `(main)/categories/[id]/page.tsx`               | page       | server     |
| `(main)/categories/[id]/loading.tsx`            | loading    | server     |
| `(main)/buckets/page.tsx`                      | page       | server     |
| `(main)/buckets/loading.tsx`                    | loading    | server     |
| `(main)/buckets/[id]/page.tsx`                  | page       | server     |
| `(main)/buckets/[id]/loading.tsx`               | loading    | server     |
| `(main)/buckets/[id]/invite/page.tsx`           | page       | server     |
| `(main)/buckets/[id]/invite/loading.tsx`        | loading    | server     |
| `(main)/budgets/page.tsx`                       | page       | server     |
| `(main)/budgets/loading.tsx`                    | loading    | server     |
| `(main)/logs/page.tsx`                         | page       | **client** |
| `(main)/logs/loading.tsx`                       | loading    | server     |
| `(main)/more/page.tsx`                         | page       | server     |
| `(main)/more/loading.tsx`                       | loading    | server     |
| `(main)/profile/page.tsx`                      | page       | server     |
| `(main)/profile/loading.tsx`                    | loading    | server     |
| `(main)/api-keys/page.tsx`                      | page       | server     |
| `(main)/api-keys/loading.tsx`                   | loading    | server     |
| `(main)/unauthorized/page.tsx`                  | page       | server     |

`expenses/loading.tsx` also covers `/expenses/new` (no closer `loading.tsx`), so no route is missing
a loading file except `/unauthorized` and `/` (neither fetches data).

---

## 3. Per-page analysis

Legend for "SSR verdict":

- **SSR-able now** – after the P0 provider fix, the page can fetch on the server and pass data into
  its existing client view with a small prop refactor.
- **Needs refactor** – the client view has local-time/browser-dependent defaults or many
  interdependent queries; SSR is possible but should come later.
- **Low value** – mostly static shell; SSR of data adds little.

Common blocker for every page: the view is a `"use client"` component that reads from the Redux store
(`useAppSelector`) and fetches through RTK Query hooks. To SSR it we keep the view client-side as the
interactive boundary and pass server-fetched data in as initial props (see §8).

### `/` (landing) – `src/app/page.tsx`

- Renders a marketing page plus `LoginOverlay` (client, only when `?login=1`).
- No data fetching. Uses `searchParams` (already async).
- Client-only deps: `LoginOverlay` → `LoginForm` → RTK Query login mutations; Radix dialog.
- **Verdict: SSR-able now.** It is already a fully server-rendered page in principle. It is blocked
  only by `PersistGate` in the root layout. Fixing P0 makes the whole landing page real SSR.

### `/dashboard` – `DashboardOverview`

- Renders `FilterBar`, stat cards (`ExpenseOverview`), `SpendingBarChart`, `ExpenseTable`.
- Fetches with `useGetOverviewStatsQuery`, `useGetChartDataQuery`, `useSearchExpensesQuery`; filters
  from `s.filters.expenses`.
- Client-only deps: Redux store + persisted filters; `recharts` (`SpendingBarChart`); `ExpenseTable`
  uses store locale/timezone/currency and local-time date grouping; `FilterBar` is client.
- Server data sources: `expenseService.getExpenseOverviewStats(userId, { filterCriteria })`,
  `expenseService.getChartData(userId, { filterCriteria })`,
  `expenseService.searchExpenses(userId, request)`.
- **Verdict: SSR-able now (P1).** Boundary: `DashboardOverview`. Highest traffic page, 3 parallel DB
  queries. Charts can stay client islands.

### `/expenses/[id]` – `ExpenseDetailView`

- Renders expense hero, images, `GoogleMap`, edit history, recent-in-category table, delete/share.
- Fetches `useGetExpenseQuery(id)`, `useSearchExpensesQuery(recentRequest)`, `useAllBuckets()`;
  reads `preferences.currency` and `preferences.dateRange`.
- Client-only deps: Redux currency/dateRange; `GoogleMap` (leaflet/browser); `window.location.origin`
  in the share handler (click-only, safe); relative time formatting (`new Date()` at render →
  hydration mismatch risk); router redirect to `/unauthorized` on error.
- Server data sources: `expenseService.getExpense(auth.id, id)`,
  `expenseService.searchExpenses(auth.id, scopedExpenseRequest(...))`,
  `bucketService.listBuckets(auth.id)`.
- **Verdict: SSR-able now (P1).** Boundary: `ExpenseDetailView`. Map stays a client island.

### `/expenses/[id]/edit` and `/expenses/new` – `ExpenseForm`

- Form with react-hook-form + zod, bucket/category dropdowns, currency selector, date-time input.
- Fetches `useGetExpenseQuery`, `useAllBuckets`, `useLazySearchCategoriesQuery`, `useGetRatesQuery`;
  reads preferred currency from Redux.
- Client-only deps: form state, `getLocalDateTimeInputValue()` (local timezone), categories loaded per
  selected bucket, dialogs, `document.getElementById` on invalid submit.
- **Verdict: needs refactor (P3).** Low SEO value, high hydration risk (local time defaults, dynamic
  category list). SSR could at best preload buckets/rates/expense into initial props.

### `/categories` – `CategoryManager`

- Renders filter bar, summary stats, category cards, add/edit/delete dialogs.
- Fetches `useListCategoriesWithStatsQuery` with `categories` filter/sort from Redux.
- Server data source: `categoryService.listCategoriesWithStats(userId, body)`.
- **Verdict: SSR-able now (P2).** Boundary: `CategoryManager`.

### `/categories/[id]` – `CategoryDetailView`

- Renders filter bar, category card, trend chart, expense table, edit/delete.
- Fetches `useGetCategoryStatsQuery({id, from, to})` and a lazy expense search in an effect that
  depends on the loaded category's `bucketId`; bounds come from `resolveDateRange(filterCriteria.date)`.
- Client-only deps: Redux filters, `recharts`, `ExpenseTable` timezone grouping.
- Server data sources: `categoryService.getCategoryStats(userId, id, from, to)` then
  `expenseService.searchExpenses(userId, mergedRequest)`.
- **Verdict: SSR-able now (P1).** Boundary: `CategoryDetailView`. Two sequential DB calls.

### `/buckets` – `BucketsPage`

- Composes `BucketsList` (`useSearchBucketsQuery`), `InvitationsSection` (`useInvitations` →
  `useListBucketsQuery`), `IncomingRequestsSection` (`useGetIncomingRequestsQuery`), plus filter bar.
- Server data sources: `bucketService.searchBuckets`, `bucketService.listBuckets`,
  `bucketService.listIncomingRequests`.
- **Verdict: SSR-able now (P2).** Boundary: `BucketsPage` (pass initial data down to the three
  sections) or three separate islands.

### `/buckets/[id]` – `BucketDetailView`

- Renders filter bar, `BucketCard`, trend chart, expense table.
- Fetches `useGetBucketStatsQuery({id, filterCriteria})`, `useGetChartDataQuery(scopedCriteria)`,
  `useSearchExpensesQuery(scopedCriteria)`.
- Server data sources: `bucketService.getBucketStats(userId, id, { filterCriteria })`, then
  `expenseService.getChartData` and `expenseService.searchExpenses`.
- **Verdict: SSR-able now (P1).** Boundary: `BucketDetailView`.

### `/buckets/[id]/invite` – `InviteView`

- Fetches `useGetBucketPreviewQuery(id)`, renders preview and a request-to-join mutation.
- Server data source: `bucketService.getBucketPreview(userId, id)`.
- **Verdict: SSR-able now (P2).** Boundary: `InviteView`. Lower traffic.

### `/budgets` – `BudgetsPage`

- Fetches `useListBudgetsQuery`, groups by bucket, renders `BudgetCard`s and an add dialog.
- Server data source: `budgetService.listBudgetsService(userId)`.
- **Verdict: SSR-able now (P1).** Boundary: `BudgetsPage`. Simplest page in the app: one query.

### `/logs` – page itself is client

- The only page with `"use client"`. It owns `useSearchLogsQuery`, filter/sort Redux state and the
  `FilterBar` + `LogsTable`.
- Server data source: `auditService.searchAuditLogs(userId, request)`.
- **Verdict: needs a small refactor (P2).** Convert `page.tsx` to a Server Component that fetches the
  first page and renders a new client `LogsView` (moving the current body there, accepting
  `initialLogs`).

### `/more` – `MorePage`

- Static settings links; header shows the current user from `useGetMeQuery`, theme toggle.
- Server data source: `userService.getCurrentUser(userId)` (or just name from auth payload).
- **Verdict: low value (P2).** Easy, but the page is mostly static links.

### `/profile` – `ProfileView`

- The only page that already fetches on the server: `getAuthPayload()`, `connectToDatabase()`,
  `userService.getCurrentUser(auth.id)`, then passes `initialProfile` into the client view.
- The client view also calls `useGetMeQuery` and `useGetPreferencesQuery`.
- **Verdict: already SSR by design, but not actually SSR-rendered because of `PersistGate`.**
  Fixing P0 is the entire change; it is the best proof that the pattern works.

### `/api-keys` – `ApiKeysPage`

- Fetches `useListApiKeysQuery`, create/revoke mutations.
- Server data source: `apiKeyService.listKeys(userId)`.
- **Verdict: SSR-able now (P2).** Boundary: `ApiKeysPage`.

### `/unauthorized`

- Static text + `searchParams.type`. No data fetching.
- **Verdict: already SSR-able** once P0 is done.

### `not-found`, `error`

- `error.tsx` is a client error boundary (required by Next). No `(main)/error.tsx` exists; errors in
  the app bubble to the root one.

---

## 4. Providers, store and SSR safety

### Where the store comes from

`src/app/layout.tsx` (server) renders `UiRestriction` → `AppProvider` → `children`.

`AppProvider` (`src/components/providers/app-provider.tsx`) is `"use client"` and does:

```tsx
const store = useMemo(() => makeStore(), []);
const persistor = useMemo(() => persistStore(store), [store]);
return (
  <AppThemeProvider>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <SessionBootstrap>
          <PwaProvider />
          {children}
          <ToastProvider />
        </SessionBootstrap>
      </PersistGate>
    </Provider>
  </AppThemeProvider>
);
```

### Is there a server-side singleton store? No.

`makeStore()` is a factory (`src/store/index.ts`) called inside `useMemo` in a client component. On the
server it runs once per request render; on the client once per mount. There is no
`export const store = configureStore(...)` at module scope, so there is no cross-request state leak.
`persistStore()` is also per store instance.

The module-level `api` object in `src/lib/api/base.ts` is shared between requests, but it is
stateless: RTK Query data lives in each store's `api` slice, not on the `api` object. That is safe.

The one shared mutable object worth flagging is `sessionListener` in `src/store/session.ts`:
`createListenerMiddleware()` and `startListening()` run at module load, and every per-request store
prepends the same middleware instance. RTK's middleware application normally closes over each store's
own `dispatch/getState`, so this is probably fine, but it is the only piece that is not
per-request. Recommended hardening: move listener creation into `makeStore()` (a factory) instead of
module scope.

`src/lib/db.ts` caches the Mongoose connection on `globalThis` intentionally; that is correct for
serverless warm instances and dev HMR. `src/config/env.ts` caches validated env; also fine.

### The real blocker: `PersistGate`

redux-persist's `PersistGate` renders `props.loading` until `persistor.getState().bootstrapped` is
true. On the server there is no localStorage (the storage module deliberately falls back to a noop
storage when `window` is undefined), rehydration never completes synchronously, so `bootstrapped` is
false during SSR and `loading={null}` renders `null`. Everything below it, including `children` passed
from the server layout, is dropped from the server HTML.

Consequence: even `/` and `/unauthorized` ship an empty body. The app is effectively 100% CSR today.
This should be validated once with `curl` on a deployed build (look for page text in the HTML), but it
follows directly from the code.

### What must change

- Render `children` during SSR. Rehydrate persisted slices **after** hydration instead of gating the
  whole tree. Options:
  - Minimal: remove `PersistGate`; create the persistor in a `useEffect` (not during render) and
    rehydrate in the background. Server and first client render both use the initial/default state,
    so hydration matches; persisted preferences/filters then arrive after mount.
  - Keep a gate only around filter-dependent widgets (a `useHydrated()` flag), not around the tree.
- Logout currently purges via redux-persist (`session.ts`). If the persistor moves out of the render
  path, expose it through a small context so `endSession` can still purge.
- `SessionBootstrap` calls `getMe` and `getPreferences` on mount for every route. Once data is
  fetched on the server, either seed those values into the store (preloaded state) or skip the
  queries when initial values are supplied, to avoid a duplicate round trip.

### Store hydration target (later phase)

For zero-duplicate SSR, create the store on the server, prefetch into it, and pass a serialized
`preloadedState` to `AppProvider`:

```ts
// server layout (target architecture)
const store = makeStore();
await store.dispatch(api.endpoints.getMe.initiate());
const state = { ...store.getState(), preferences: { ...initialPreferencesState, currency } };
return <AppProvider preloadedState={state}>{children}</AppProvider>;
```

This requires moving `AppProvider` below the root layout (e.g. into `(main)/layout.tsx`) so a server
layout can pass it props, and giving the landing its own lighter provider. It is the cleanest end
state but a bigger refactor; the props-based approach in §8 gets most of the benefit first.

---

## 5. Server data access layer

Every service is already callable from Server Components:

| Page               | Service call(s)                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| dashboard          | `expenseService.getExpenseOverviewStats`, `getChartData`, `searchExpenses`                       |
| expenses/[id]      | `expenseService.getExpense`, `searchExpenses`, `bucketService.listBuckets`                       |
| expenses/[id]/edit | `expenseService.getExpense`, `bucketService.listBuckets`, `categoryService.searchCategories`, `fxService.getRates` |
| categories         | `categoryService.listCategoriesWithStats`                                                       |
| categories/[id]    | `categoryService.getCategoryStats`, `expenseService.searchExpenses`                             |
| buckets            | `bucketService.searchBuckets`, `listBuckets`, `listIncomingRequests`                            |
| buckets/[id]       | `bucketService.getBucketStats`, `expenseService.getChartData`, `searchExpenses`                 |
| buckets/[id]/invite| `bucketService.getBucketPreview`                                                                |
| budgets            | `budgetService.listBudgetsService`                                                               |
| logs               | `auditService.searchAuditLogs`                                                                  |
| more               | `userService.getCurrentUser`                                                                    |
| profile            | `userService.getCurrentUser` (already)                                                           |
| api-keys           | `apiKeyService.listKeys`                                                                        |

Important: **API route handlers call `connectToDatabase()`; services do not** (except
`apiKeyService.resolveBearer`). Every SSR page must call `connectToDatabase()` before its service
calls, exactly like `profile/page.tsx` does.

Do not call the app's own `/api/*` endpoints from Server Components: relative `fetch("/api/...")`
does not work server-side without an absolute origin, and it would add a second function invocation
and a second cold start. Call the service directly.

Initial request shapes can reuse `initialFiltersState` from `src/store/slices/filtersSlice.ts`
(server-safe: the file has no `"use client"`), `expenseCriteriaForVariant`, `categoryCriteria`,
`bucketCriteria`, `auditCriteria`, `sortForVariant` from `src/components/filters/variants.ts` (also
server-safe), and `resolveDateRange` / `filterBounds` from `src/lib/date-range.ts` / `src/lib/filters.ts`.

Serialization: props crossing the server/client boundary must be serializable. Services mostly return
DTOs with string ids/ISO dates, but verify per response (no raw Mongoose `ObjectId`/`Buffer`). Add a
small `serialize`/`toPlain` helper at the boundary if needed.

---

## 6. Auth and route gating

### How auth is read

`src/lib/auth.ts`:

- `getAuthPayload()` first reads `headers()` for `Authorization: Bearer` (API key path, resolves via
  `apiKeyService.resolveBearer`), then `cookies()` for `tmb_auth`, verifies the JWT and returns
  `{ ...payload, method: "cookie" }`.
- `headers()` and `cookies()` are async in this Next version and are dynamic APIs. Calling them from
  a Server Component is fully supported on the Node runtime and makes the route dynamic.
- On missing/invalid auth it throws `AppError(401, UNAUTHORIZED)`.

`src/proxy.ts` deliberately imports only `verifyToken` from `src/lib/jwt.ts` (no DB, no bcrypt):
it decodes the token, checks `exp`, and redirects. It does not verify the signature for app routes.
`/profile` is **not** in `PROTECTED_ROUTES` nor in the proxy matcher, so its page-level auth check is
the only gate. `/auth/login` is not a real page; the proxy rewrites it to `/?login=1`.

### Guidance for Server Components

```ts
// src/lib/server/session.ts (new)
import "server-only";
import { redirect } from "next/navigation";

import { getAuthPayload } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";

export async function requireAuth() {
  const auth = await getAuthPayload().catch(() => null);
  if (!auth) redirect("/?login=1");
  await connectToDatabase();
  return auth;
}
```

- `redirect()` throws `NEXT_REDIRECT`; never wrap it in the same `try/catch` as service calls.
- For resource pages, catch the service `AppError` and `redirect("/unauthorized?type=expense")` (or
  `notFound()`), matching today's client behavior.
- Identity pages (`/profile`, `/api-keys`) should call `assertCookieSession(auth)` if API-key access
  must stay disallowed.
- Wrap with `React.cache()` so layout and page share one auth/DB lookup per request.
- Prefer adding auth in `(main)/layout.tsx` for a single gate across protected pages, but note the
  layout cannot pass state up to the root `AppProvider`; per-page `requireAuth()` is simpler and
  dedupes via `cache()`.

No change is needed to `proxy.ts` for SSR, but adding `/profile` to the matcher would remove the
one unguarded route.

---

## 7. Loading UX

Existing coverage is good: skeletons in `src/components/skeletons/*` and a `loading.tsx` for nearly
every data route (`dashboard`, `expenses`, `expenses/[id]`, `expenses/[id]/edit`, `categories`,
`categories/[id]`, `buckets`, `buckets/[id]`, `buckets/[id]/invite`, `budgets`, `logs`, `more`,
`profile`, `api-keys`).

What changes with real SSR:

- `loading.tsx` becomes meaningful: while the server awaits MongoDB, the fallback streams to the
  browser. Today it appears only during client-side navigation after hydration.
- Add route-level `error.tsx` (at least `(main)/error.tsx`, plus `expenses/[id]/error.tsx`,
  `categories/[id]/error.tsx`, `buckets/[id]/error.tsx`) so a failed DB fetch does not blank the app.
- Inside detail pages, split slow sections into `<Suspense>` with the existing skeletons so the
  entity header and table can stream before the chart (recharts is a client island anyway).
- For redirects (unauthorized), do the auth/404 check before rendering any skeleton to avoid a
  skeleton flash.
- Keep `PersistGate`-style blocking out of the loading path; skeletons must render on the server.

---

## 8. Migration patterns

### Pattern A – Server page fetches, client view accepts initial props (recommended first)

```tsx
// src/app/(main)/expenses/[id]/page.tsx (server)
export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireAuth();

  let expense;
  try {
    expense = await expenseService.getExpense(auth.id, id);
  } catch {
    redirect("/unauthorized?type=expense");
  }

  const [{ items: buckets }, recent] = await Promise.all([
    bucketService.listBuckets(auth.id),
    expenseService.searchExpenses(auth.id, scopedExpenseRequest({ ... })),
  ]);

  return (
    <ExpenseDetailView
      id={id}
      initialExpense={expense}
      initialBuckets={buckets}
      initialRecent={recent}
    />
  );
}
```

```tsx
// src/features/expenses/expense-detail-view.tsx (client boundary)
const { data: expense } = useGetExpenseQuery(id, { skip: Boolean(initialExpense) });
const currentExpense = expense ?? initialExpense;
```

- Keeps mutations, pagination, filters and dialogs client-side.
- `skip` avoids a duplicate request for data the server already fetched. Where args can change
  (filters, pagination), skip only while they equal the server's initial args; otherwise let the
  hook run.
- If skipping is too invasive, a simpler first cut is `const data = query.data ?? initialData`, which
  removes the blank screen but still revalidates once in the background.

### Pattern B – Client view stays, but its query is seeded

For pages where several sibling components each own a query (buckets list, invitations, requests),
either lift them into one client boundary with initial props, or wrap them in a client
`SeedProvider` that calls `api.util.upsertQueryData` in an effect. Pattern A with one boundary is
simpler and recommended.

### Pattern C – URL as filter source (later)

Persisted Redux filters cannot be read on the server. Once initial SSR works, consider moving
filter/sort/page to search params (`?date=THIS_MONTH&sort=paidAt:DESC&page=2`) so:

- the server can render the exact requested view,
- back/forward and shareable links work,
- redux-persist only keeps preferences, not list state.

This is the clean long-term answer to "filter changes stay CSR": the first render is server-side for
any URL, then changes update the URL and refetch client-side.

---

## 9. Vercel Hobby constraints

(Confirm exact limits against current Vercel docs before tuning; Hobby limits change.)

- **Function duration**: Hobby defaults to ~10s and allows up to 60s for Node.js functions. Set
  `export const maxDuration = 30` on heavy pages (dashboard, detail pages) so a cold start + Mongo
  connect cannot hit the default timeout.
- **Cold starts**: each new function instance pays JS boot + Mongoose connect. `src/lib/db.ts`
  reuses the connection within an instance via `globalThis`, which is the right approach. Keep SSR
  pages to a handful of queries and run independent queries with `Promise.all`.
- **Connection topology**: page/RSC functions and `/api` route functions are separate serverless
  functions, so they do not share the Mongoose cache. SSR direct-to-DB is still better than calling
  your own API (one hop less), but budget for one connection per warm instance.
- **Region**: deploy the functions close to the MongoDB region (`preferredRegion` / project region)
  to keep query latency low.
- **Streaming**: supported. `loading.tsx` + `Suspense` stream the shell and skeletons while data
  resolves. Do not `await` everything at the top of the page if one section is slow.
- **Concurrency / invocations**: SSR turns cheap cached navigations into function invocations.
  Monitor Hobby usage; keep `keepUnusedDataFor` defaults and avoid refetch loops.
- **Caching**: never cache authenticated user data across users. `React.cache()` is safe (per
  request). Avoid `unstable_cache`/`force-static` for these pages.
- **MongoDB**: with `bufferCommands: false` every query fails fast if connect was not awaited, so
  always `await connectToDatabase()` first. Consider `serverSelectionTimeoutMS` and a modest
  `maxPoolSize` on constrained instances.

---

## 10. Prioritized roadmap

Effort: S < half a day, M 0.5–2 days, L > 2 days.

### P0 – Unblock SSR (do first)

| Task                                                                 | Effort | Risk |
| -------------------------------------------------------------------- | ------ | ---- |
| Replace `PersistGate` blocking with post-hydration rehydration       | M      | M    |
| Add `src/lib/server/session.ts` (`requireAuth`, `getPreferences`, `cache`) | S  | L    |
| Add `(main)/error.tsx` and a `useHydrated()` helper                   | S      | L    |
| Hardening: per-store `sessionListener` factory                       | S      | L    |

Exit criteria: `curl` of `/` and `/profile` shows real content in the HTML; client filter changes
still work after rehydration; logout still purges persisted state.

### P1 – High-value pages

| Route            | Boundary                 | Change                                                       | Effort | Risk |
| ---------------- | ------------------------ | ------------------------------------------------------------ | ------ | ---- |
| `/profile`       | `ProfileView`            | none beyond P0 (already server-fetched)                       | S      | L    |
| `/budgets`       | `BudgetsPage`            | one server query + initial prop                              | S      | L    |
| `/expenses/[id]` | `ExpenseDetailView`      | expense + buckets + recent in parallel; error → unauthorized | M      | M    |
| `/categories/[id]` | `CategoryDetailView`   | stats then scoped expenses                                   | M      | M    |
| `/buckets/[id]`  | `BucketDetailView`       | stats + chart + expenses                                     | M      | M    |
| `/dashboard`     | `DashboardOverview`      | 3 parallel queries; charts stay client                       | M      | M    |

### P2 – Lists and secondary pages

| Route                 | Boundary                 | Effort | Risk |
| --------------------- | ------------------------ | ------ | ---- |
| `/categories`         | `CategoryManager`        | M      | M    |
| `/buckets`            | `BucketsPage`            | M      | M    |
| `/logs`               | new `LogsView` (page → server) | M   | M    |
| `/api-keys`           | `ApiKeysPage`            | S      | L    |
| `/more`               | `MorePage`               | S      | L    |
| `/buckets/[id]/invite` | `InviteView`             | S      | L    |

### P3 – Forms / low value

| Route                 | Boundary      | Note                                                    | Effort | Risk |
| --------------------- | ------------- | ------------------------------------------------------- | ------ | ---- |
| `/expenses/[id]/edit`  | `ExpenseForm` | local-time defaults, per-bucket categories               | L      | M    |
| `/expenses/new`       | `ExpenseForm` | same, no expense to load                                | L      | M    |

### Not feasible / not worth doing

- SSR of actual chart SVG: `recharts` (`ResponsiveContainer`) needs layout measurement. SSR the data
  summary/skeleton and keep the chart a client island.
- SSR of modal/dialog/filter-dialog contents and `GoogleMap`.
- Reading persisted Redux filters on the server: impossible without moving them to URL/cookie.
- Fully SSR-ing the expense form's default values (local datetime, selected bucket from persisted
  state) in the first phases.

---

## 11. Concrete first implementation steps

### Step 1 – Unblock SSR in `AppProvider`

1. In `src/components/providers/app-provider.tsx`, stop gating `children` on `PersistGate`:
   - create the persistor in a `useEffect` (so rehydration starts after hydration),
   - render `Provider` → `SessionBootstrap` → `children` directly,
   - expose the persistor via a small context for logout purge.
2. Update `src/store/session.ts` `endSession` to use the context persistor (or keep dispatching
   `PURGE` if redux-persist still handles it).
3. Add `src/hooks/use-hydrated.ts` and use it only where persisted filters would cause a visible
   mismatch (filter-dependent lists), not around the whole tree.
4. Move `sessionListener` creation into `makeStore()`.
5. Validate: landing page HTML contains content; profile shows the server-fetched name; no hydration
   warnings; filters still restore after reload.

### Step 2 – Server session helper

Create `src/lib/server/session.ts` with `requireAuth()` (see §6), wrapping `React.cache()`, and a
`getInitialCurrency(auth)` helper using `preferenceService.getCurrency(auth.id)`.

### Step 3 – `/expenses/[id]` (proof of the detail pattern)

1. In `page.tsx`: `requireAuth()`, then `Promise.all` of `expenseService.getExpense`,
   `bucketService.listBuckets`, and the recent search (build it after expense is known:
   `scopedExpenseRequest` needs `expense.categoryId`/`bucketId`, so fetch expense first, then run the
   search and buckets in parallel).
2. Catch the expense `AppError` and redirect to `/unauthorized?type=expense`.
3. Change `ExpenseDetailView` props to accept `initialExpense`, `initialBuckets`, `initialRecent`;
   use `query.data ?? initial` and skip the query while the request is unchanged.
4. Keep `GoogleMap` and share/delete handlers client-side.
5. Move `formatRelativeToNow` calls into a client-only subtree or accept the small hydration risk
   (recommend rendering relative time after mount).

### Step 4 – `/budgets` (smallest list pattern)

1. `requireAuth()` → `budgetService.listBudgetsService(auth.id)`.
2. Pass `initialGroups` into `BudgetsPage`; use `data ?? initialGroups` and skip the list query until
   a mutation invalidates it.
3. Verify the existing `loading.tsx` streams during the DB call.

### Step 5 – `/dashboard`

1. Build the default request from `initialFiltersState.expenses` and `sortForVariant`.
2. `Promise.all([overview, chart, search])` on the server.
3. Pass the three results into `DashboardOverview` and use them as fallbacks.
4. Keep `SpendingBarChart` as a client island (optionally `dynamic(..., { ssr: false })` if recharts
   causes hydration noise).

### Step 6 – `/categories/[id]` and `/buckets/[id]`

Same shape as step 3: auth → entity stats (needed for scope/bounds) → parallel chart/expenses → pass
initial props into the existing view.

---

## 12. Risks and validation checklist

- **Hydration mismatches**: relative dates (`formatRelativeToNow`, `formatShortDateTime`), local-day
  grouping in `ExpenseTable`, theme (`next-themes`), persisted filters/currency. Mitigate by rendering
  time-dependent/theme-dependent bits after mount and by seeding preferences from the server.
- **Duplicate fetches**: without `skip`/seeding, every SSR page refetches in the browser. Measure
  network after each page.
- **Auth drift**: proxy checks only expiry; pages must handle invalid signatures and redirect.
- **Serialization**: assert no `ObjectId`/`Date`/class instances cross into client props.
- **DB load**: dashboard + detail pages add 2–4 queries per navigation. Watch Hobby function
  duration and Atlas connection counts.
- **PWA/service worker**: `PwaProvider` registers `/sw.js`; a stale service worker can mask SSR
  changes during testing. Test with SW disabled.
- **Validation plan**: after P0, `curl` the HTML of `/`, `/profile`, `/budgets`; compare with the
  rendered page. Then add one page at a time and check Lighthouse/WebPageTest TTFB and LCP on a
  Vercel preview.
