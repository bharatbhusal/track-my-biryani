# Zod Validation Review

- **Project:** expense-tracker (`track-my-biryani`) — Next.js 16 App Router, TypeScript, MongoDB/Mongoose, Zod v4
- **Branch:** `review/zod-validation`
- **Date:** 2026-12-16
- **Method:** static analysis only (read/grep; no build or tests in this worktree)
- **Scope:** `src/` (API routes, controllers, services, repositories, lib, config, frontend forms) and `test/`

No source code was changed by this review.

---

## Executive summary

Zod is present and used meaningfully, but validation is concentrated in a few services rather than applied consistently at the HTTP boundary.

1. **One shared schema module.** Almost all server-side schemas live in `src/lib/validators.ts` (227 lines, 19 exported schemas plus one inferred type). The only other server schema is `envSchema` in `src/config/env.ts`. Four client forms define their own inline schemas.
2. **Services validate, routes/controllers mostly do not.** 19 of the 22 Zod parse call sites are inside services (two are controllers, one is config). No route handler validates a body, query or param with Zod. Controllers call `request.json()` raw and forward `unknown` bodies to services.
3. **Malformed JSON is a 500, not a 400.** 14 `request.json()` calls have no `.catch(...)`; a `SyntaxError` from bad/empty JSON falls through `errorResponse` to the generic 500 branch (`src/lib/api-response.ts:41-50`).
4. **No param or search-param validation.** Every `[id]` / `[userId]` route param and every query string is consumed as a raw string. Safety relies on ad-hoc `Types.ObjectId.isValid` guards scattered through repositories, not on a validation layer.
5. **Mongoose duplicates the Zod shapes and has drifted** (max lengths, enums, required fields). Mongoose `ValidationError` / duplicate-key errors are not mapped to 4xx, so drift surfaces as 500s.
6. **Error mapping is narrow.** Only `ZodError` and `AppError` get 4xx treatment in `src/lib/api-response.ts`; `SyntaxError`, `CastError`, `BSONError`, `MongooseError`, `MongoServerError` and `TypeError` all become 500 with the raw internal message echoed to the client.
7. **Client schemas are duplicated, not shared.** `loginSchema` exists twice (client + server), `expenseSchema` exists client-side and server-side with different fields, and credentials/profile validation exists only client-side plus hand-written checks on the server.
8. **No tests target the validators.** `test/lib/` has no `validators.test.ts`; only a couple of service-level rejection tests exist (`preference.service.test.ts:44`, `expense.service.test.ts:156`).

---

## 1. Where schemas are defined

### 1.1 Shared server schemas — `src/lib/validators.ts`

| Schema | Line | Validates | Consumed by |
| --- | --- | --- | --- |
| `loginSchema` | 14-17 | `{ username: string 6..20, password: string >=8 }` | `auth.service.ts:24` |
| `createApiKeySchema` | 19-21 | `{ name: trimmed 1..60 }` | `api-key.controller.ts:19` |
| `updatePreferenceSchema` | 23-25 | `{ currency: enum(SUPPORTED_CURRENCIES) }` | `preference.controller.ts:15` |
| `categorySchema` | 27-32 | `{ name 1..50, color?: hex, emoji?: trimmed <=8, bucketId: string }` | `category.service.ts:78,120` (create **and** update) |
| `expenseSchema` | 39-55 | `{ title 1..120, amount >=0 rounded, categoryId, bucketId, notes<=400, images[]<=5 default [], location?, currency?, paidAt?: iso }` | `expense.service.ts:28`, `.partial()` at `:92` |
| `bucketSchema` | 57-60 | `{ name trimmed 1..50, icon?: trimmed 1..8 }` | `bucket.service.ts:47,130` (create **and** update) |
| `inviteSchema` | 62-64 | `{ username: trimmed 1..20 }` | `bucket.service.ts:175` |
| `sortDirectionSchema` (private) | 66 | `enum(SORT_DIRECTIONS)` | internal |
| `objectIdString` (private) | 69 | 24-hex string | filter selections |
| `dateFilterSchema` (private) | 71-84 | discriminated union on `preset`, `CUSTOM` requires `from`/`to` ISO + range refine | internal |
| `bucketSelectionSchema` (private) | 86-93 | `PERSONAL \| ALL \| MULTIPLE(ids 1..100)` | internal |
| `ownerSelectionSchema` (private) | 95-102 | `ME \| ALL \| MULTIPLE(ids 1..100)` | internal |
| `categorySelectionSchema` (private) | 104-110 | `ALL \| MULTIPLE(ids 1..100)` | internal |
| `paginationSchema` (private) | 112-115 | coerce int `page 1..1000` default 1, `pageSize 1..300` default 20 | internal |
| `expenseSortSchema` / `categorySortSchema` / `bucketSortSchema` / `auditSortSchema` (private) | 117-135 | `{ field: enum(...), direction }` with defaults | internal |
| `expenseFilterSchema` | 137-145 | bucket/category/owner/date defaults + `hasNotes`, `hasLocation`, `q<=120` | internal (and via the schemas below) |
| `categoryFilterSchema` (private) | 147-152 | bucket/owner/date?/q | internal |
| `auditFilterSchema` (private) | 154-158 | bucket/owner/date | internal |
| `bucketFilterSchema` (private) | 160-163 | date/owner? | internal |
| `expenseSearchSchema` | 165-169 | `{ filterCriteria?, sortCriteria?, pagination? }` | `expense.service.ts:324` |
| `categorySearchSchema` | 171-175 | same wrapper with category filter/sort | `category.service.ts:318` |
| `bucketSearchSchema` | 177-181 | same wrapper with bucket filter/sort | `bucket.service.ts:479` |
| `auditSearchSchema` | 183-187 | same wrapper with audit filter/sort | `audit.service.ts:23` |
| `categoryDistributionSchema` | 189-191 | `{ filterCriteria?: expenseFilterSchema }` | `category.service.ts:243` |
| `chartOverviewSchema` | 193-195 | `{ filterCriteria?: expenseFilterSchema }` | `expense.service.ts:223` |
| `distributionSchema` | 197-200 | `{ dimension: enum, filterCriteria? }` | **unused** |
| `categoryStatsSummarySchema` | 202-205 | `{ filterCriteria?: categoryFilter, sortCriteria? }` | `category.service.ts:47,260` |
| `bucketStatsSchema` | 207-209 | `{ filterCriteria?: expenseFilterSchema }` | `bucket.service.ts:89` |
| `budgetSchema` | 211-217 | `{ bucketId, categoryId?, amount, currency?, period }` | `budget.service.ts:73` |
| `budgetUpdateSchema` | 219-225 | same fields optional | `budget.service.ts:148` |
| `LoginInput` type | 227 | `z.infer<typeof loginSchema>` | **unused** |

Notes:

- `z.infer` is used exactly twice in the codebase (`env.ts:19`, `validators.ts:227`). Everything else is a hand-written interface.
- `paginationSchema` hardcodes `max(300)` and default `20`, while `src/constants/validation.ts:12-14` exports `DEFAULT_PAGE`, `DEFAULT_PAGE_SIZE` and `MAX_PAGE_SIZE` that are **imported nowhere**.
- `loginSchema` hardcodes username `6..20`, while `USERNAME_MIN_LENGTH` is `4` (`src/constants/validation.ts:5`) and is what the profile form and `auth.service.updateCredentials` enforce.

### 1.2 Environment schema — `src/config/env.ts`

`envSchema` (`:5-17`) validates `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, Cloudinary credentials, `NEXT_PUBLIC_API_URL`, and Google OAuth values. It is parsed once with `safeParse` (`:24`) and cached (`:48-54`); failures throw a plain `Error` listing the issues (`:38-43`). The module is `server-only` and exported through a lazy `Proxy` (`:56-60`).

### 1.3 Client-side inline schemas

| File | Lines | Schema | Notes |
| --- | --- | --- | --- |
| `src/features/auth/login-form.tsx` | 27-34 | `loginSchema` | Duplicates server `loginSchema` (same 6/20 and 8 rules, different messages); trims username client-side only |
| `src/features/auth/credentials-form.tsx` | 23-26 | `{ username? trimmed lowercased, password? >=8 }` | No server-side Zod counterpart |
| `src/features/expenses/expense-form.tsx` | 42-49 | `{ title, amount, categoryId, paidAt, notes?, bucketId }` | Subset/mismatch vs server `expenseSchema` (no images/location/currency, notes unbounded, paidAt only non-empty) |
| `src/features/profile/edit-profile-dialog.tsx` | 25-36 | `{ name, username 4..20, password "" or >=8 }` | Uses shared username constants; server re-implements the checks manually |

`src/features/buckets/bucket-form.tsx:43` and `src/features/categories/category-form.tsx:63` use `useForm` with **no resolver** and no schema at all.

### 1.4 Mongoose schemas (second, parallel source of truth)

`src/models/*.ts` re-declare the same shapes with different rules, e.g.:

- `Expense.ts:11-12` `title` required/trim, `amount` min 0; no max lengths (Zod has 120/400/5).
- `Budget.ts:25-31` amount min 0, currency enum, period enum — duplicates `validators.ts:211-225`.
- `Bucket.ts:32` name required/trim (no max 50).
- `Category.ts:17-18` name/color required (no max 50, no hex check).
- `ApiKey.ts:10` name `maxlength: 60` — one of the few that matches Zod.
- `User.ts` has no username length/regex constraint despite `USERNAME_REGEX`.

---

## 2. Every parse call site

There are **22** Zod parse entry points: 21 `.parse(...)` and 1 `.safeParse(...)`. There are **no** `.parseAsync` calls.

| # | File:line | Call | Input validated | Schema | Layer |
| --- | --- | --- | --- | --- | --- |
| 1 | `src/config/env.ts:24` | `safeParse` | subset of `process.env` | `envSchema` | config |
| 2 | `src/controllers/api-key.controller.ts:19` | `parse` | JSON body of `POST /api/auth/api-keys` | `createApiKeySchema` | controller |
| 3 | `src/controllers/preference.controller.ts:15` | `parse` | JSON body of `PATCH /api/preferences` | `updatePreferenceSchema` | controller |
| 4 | `src/services/auth.service.ts:24` | `parse` | JSON body of `POST /api/auth/login` | `loginSchema` | service |
| 5 | `src/services/expense.service.ts:28` | `parse` | body of `POST /api/expenses` | `expenseSchema` | service |
| 6 | `src/services/expense.service.ts:92` | `parse` | body of `PATCH /api/expenses/[id]` | `expenseSchema.partial()` | service |
| 7 | `src/services/expense.service.ts:223` | `parse` | body of `POST /api/expenses/overview` and `/chart` | `chartOverviewSchema` | service |
| 8 | `src/services/expense.service.ts:324` | `parse` | body of `POST /api/expenses/search` | `expenseSearchSchema` | service |
| 9 | `src/services/audit.service.ts:23` | `parse` | body of `POST /api/audit/search` | `auditSearchSchema` | service |
| 10 | `src/services/bucket.service.ts:47` | `parse` | body of `POST /api/buckets` | `bucketSchema` | service |
| 11 | `src/services/bucket.service.ts:89` | `parse` | body of `POST /api/buckets/[id]/stats` | `bucketStatsSchema` | service |
| 12 | `src/services/bucket.service.ts:130` | `parse` | body of `PATCH /api/buckets/[id]` | `bucketSchema` | service |
| 13 | `src/services/bucket.service.ts:175` | `parse` | body of `POST /api/buckets/[id]/invite` | `inviteSchema` | service |
| 14 | `src/services/bucket.service.ts:479` | `parse` | body of `POST /api/buckets/search` | `bucketSearchSchema` | service |
| 15 | `src/services/budget.service.ts:73` | `parse` | body of `POST /api/budgets` | `budgetSchema` | service |
| 16 | `src/services/budget.service.ts:148` | `parse` | body of `PATCH /api/budgets/[id]` | `budgetUpdateSchema` | service |
| 17 | `src/services/category.service.ts:47` | `parse` | body of `POST /api/categories/stats` | `categoryStatsSummarySchema` | service |
| 18 | `src/services/category.service.ts:78` | `parse` | body of `POST /api/categories` | `categorySchema` | service |
| 19 | `src/services/category.service.ts:120` | `parse` | body of `PATCH /api/categories/[id]` | `categorySchema` | service |
| 20 | `src/services/category.service.ts:243` | `parse` | body of `POST /api/categories/distribution` | `categoryDistributionSchema` | service |
| 21 | `src/services/category.service.ts:260` | `parse` | body of `POST /api/categories/stats-summary` | `categoryStatsSummarySchema` | service |
| 22 | `src/services/category.service.ts:318` | `parse` | body of `POST /api/categories/search` | `categorySearchSchema` | service |

Non-Zod parses that look similar (not validation):

- `src/proxy.ts:30` `JSON.parse(atob(...))` to read the JWT `exp` claim.
- `src/lib/uploads/client.ts:90` `JSON.parse(xhr.responseText)`.

---

## 3. Which layer validates

### 3.1 Routes (`src/app/api/**/route.ts`) — no Zod

All 44 route files follow the same pattern: `connectToDatabase()` → call controller → `successResponse` / `errorResponse` inside `try/catch`. No route parses a body, query or param with Zod.

Exceptions that do their own input handling:

- `src/app/api/auth/google/start/route.ts:10` reads `request.json().catch(() => ({}))` and passes the untyped object to `googleController.beginSignIn`.
- `src/app/api/auth/check-username/route.ts:10-14` reads `username` from the query string and, when missing, calls `errorResponse(new Error("username is required"))` → **HTTP 500**.
- `src/app/api/auth/callback/google/route.ts:36-53` reads `error`, `code`, `state` from the query string without validation (state is looked up in the DB, which is a reasonable guard).

### 3.2 Controllers (`src/controllers`) — 2 of 11 validate

- `api-key.controller.ts:18-19` and `preference.controller.ts:14-15` parse with Zod.
- The other nine controllers (`auth`, `bucket`, `budget`, `category`, `expense`, `audit`, `export`, `upload`, `user`, `google`) pass raw values through:
  - Bodies: `await request.json()` (14 unguarded, 10 with `.catch(() => ({}))`).
  - Params: `const { id } = await context.params` (22 sites) with no format check.
  - Query: `nextUrl.searchParams.get(...)` in `category.controller.ts:49-50`, `export.controller.ts:8`, `upload.controller.ts:8`.

### 3.3 Services (`src/services`) — where almost all validation happens

Validating services: `expense`, `category`, `bucket`, `budget`, `audit`, `auth.loginUser`.

Services that accept raw input without a schema:

- `auth.service.ts:85-143` `updateCredentials` hand-checks `name`, `username` (regex/length), `password` (no length check at all) after receiving `data` typed as `{ name?: string ... }` but actually unknown JSON. A non-string `name`/`username` (e.g. `{ "name": 1 }`) reaches `.trim()` → `TypeError` → 500.
- `export.service.ts:12-15` manually validates `type` against three literals (correct, but not Zod).
- `upload.service.ts:6-8` forwards `publicId` unvalidated into the Cloudinary signature (`lib/cloudinary/server.ts:40`).
- `preference.service.ts:13-16` re-checks currency with `isSupportedCurrency` even though the controller already parsed an enum (double validation).
- `google-identity.service.ts` validates OAuth state against the DB and Google claims manually (no schema), though it does check `sub` and `email_verified` (`lib/google-oidc.ts:85-91`).

### 3.4 Repositories (`src/repositories`) — incidental guards only

Repositories do not validate shapes. They rely on Mongoose casting plus scattered `Types.ObjectId.isValid` checks (29 occurrences across `bucket`, `expense`, `budget`, `category`, `user`, `api-key`, `preference`, `google-identity` repositories, plus 2 more in `lib/query-builders`). This is why most bad `[id]` params return 404 instead of 500 — but only for the code paths that happen to be guarded. Any repository path that calls `new Types.ObjectId(raw)` or queries with a raw string without a guard throws a Mongoose/BSON error.

### 3.5 lib/config

- `src/config/env.ts` is the only lib-level schema (validated lazily).
- `src/lib/query-builders/shared.ts:22-24` filters invalid ids before `new Types.ObjectId(...)`; `:78-87` validates the sort field against an allowlist (400 via `AppError`).
- `src/lib/jwt.ts:16-21` casts the decoded JWT to `AuthUser` without shape validation.
- `src/lib/api-response.ts` is the only error-mapping layer.

### 3.6 Client

- `src/lib/api/client.ts:55-66` casts `response.json()` to `ApiResponse<T>` and returns `payload.data as T`. No runtime validation of responses.
- `src/lib/filters.ts:45-46, 53-60, 67-75, 82-87` cast criteria objects between variants.
- `src/store/persist.ts:30-63` casts rehydrated Redux state.

### 3.7 Layer inconsistency summary

| Inconsistency | Example |
| --- | --- |
| Same kind of endpoint validates in different layers | `PATCH /api/preferences` parses in the controller, `PATCH /api/buckets/[id]` parses in the service |
| Same schema reused for create and update with different semantics | `bucketSchema` at `bucket.service.ts:47` and `:130` (update requires `name`); `categorySchema` at `category.service.ts:78` and `:120` (update requires `bucketId`) |
| Validation duplicated | `preference` controller enum + service `isSupportedCurrency`; `login` min-6 client + server |
| Validation only on the client | `credentials-form.tsx`, `edit-profile-dialog.tsx` password rules; server does not enforce password length |
| Body validation but no param validation | every `[id]` route |
| Unvalidated body reaching repositories | `auth/credentials` → `userRepository.updateUser` |

---

## 4. Gaps

### 4.1 Raw `request.json()` (no `.catch`)

These produce a 500 on empty or malformed JSON because the `SyntaxError` is not a `ZodError` or `AppError`:

- `src/controllers/auth.controller.ts:12` (login), `:36` (credentials)
- `src/controllers/bucket.controller.ts:10` (search), `:21` (create), `:35` (update), `:48` (invite)
- `src/controllers/budget.controller.ts:13` (create), `:20` (update)
- `src/controllers/category.controller.ts:8` (search), `:20` (create), `:33` (update)
- `src/controllers/expense.controller.ts:8` (search), `:14` (create), `:39` (update)

The following use `.catch(() => ({}))` and therefore at least degrade to a 400 from the downstream schema (or silently to defaults): `google/start/route.ts:10`, `api-key.controller.ts:18`, `audit.controller.ts:8`, `bucket.controller.ts:28`, `category.controller.ts:14,56,62`, `expense.controller.ts:20,26`, `preference.controller.ts:14`.

### 4.2 Params and search params cast without validation

- Route params: 22 sites in controllers (see §3.2), covering bucket ids, member/request user ids, budget ids, category ids, expense ids and API-key ids. No 24-hex validation, so behavior depends on whether the downstream repository guards.
- `src/controllers/category.controller.ts:49-50` `from`/`to` query strings → `category.service.ts:210-225` only checks presence, then `new Date(from)` / `new Date(to)`. An invalid string yields `Invalid Date` into the aggregation pipeline (`category.repository.ts` `getCategoryRangeStats`) → MongoDB/BSON error → 500, or a silently empty result.
- `src/controllers/export.controller.ts:8` `type` → validated manually in `export.service.ts:13`.
- `src/controllers/upload.controller.ts:8` `publicId` → unvalidated into Cloudinary signature.
- `src/app/api/auth/check-username/route.ts:11` `username` → only presence checked; no format/length normalization schema (it trims/lowercases at `:16`).

### 4.3 Environment validation

`src/config/env.ts` is the strongest part of the codebase, but:

- `DATABASE_URL` and `NEXT_PUBLIC_API_URL` are `z.string().min(1)`, not `z.url()` / connection-string checks.
- `JWT_SECRET` only has a 16-character minimum; no entropy check.
- `AUTH_GOOGLE_ID/SECRET` default to `""`, so missing Google config is only detected at runtime by `google-identity.service.ts:37-41` (throws a 500).
- `CLOUDINARY_*` are all required even for features that never upload.
- Validation is lazy: the first import that touches `env` triggers it. That is intentional (`server-only` + `Proxy`), but a route that fails before touching `env` would not catch misconfiguration at startup.
- No client-exposed env schema: `NEXT_PUBLIC_API_URL` sits in a `server-only` module while the browser client (`src/lib/api/client.ts:15-21`) just uses relative paths.

### 4.4 Mongoose schemas duplicating Zod shapes

| Domain | Zod | Mongoose | Drift |
| --- | --- | --- | --- |
| Expense | `validators.ts:39-55` | `models/Expense.ts:11-12, 33` | Zod caps title 120, notes 400, images 5; model has none. Zod `paidAt` optional; model required with default |
| Budget | `validators.ts:211-225` | `models/Budget.ts:25-30` | Both enums, but Zod is the only place with the rounded-amount transform |
| Bucket | `validators.ts:57-60` | `models/Bucket.ts:32` | Zod caps name 50 and icon 8; model does not |
| Category | `validators.ts:27-32` | `models/Category.ts:17-18` | Zod checks hex color and length; model only requires strings |
| ApiKey | `validators.ts:19-21` | `models/ApiKey.ts:10` | Both cap at 60 (rare agreement) |
| Preference | `validators.ts:23-25` | `models/Preference.ts:14` | Both use `SUPPORTED_CURRENCIES` |
| User | manual checks in `auth.service.ts:105-131` | `models/User.ts` | Regex/length live only in service/constants, not the model |

Consequence: a Mongoose validation failure (e.g. required `paidAt`, enum `period`, min amount) is **not** a Zod error and becomes a 500.

### 4.5 Semantic gaps inside existing schemas

- Ids are plain strings: `categorySchema.bucketId` (`validators.ts:31`) has no `.min(1)`; `expenseSchema.categoryId/bucketId` (`:42-43`) and `budgetSchema.bucketId` (`:212`) are not 24-hex checked even though `objectIdString` exists at `:69` for filters only.
- `expenseSchema.images` (`:45`) accepts any strings; no URL check. `location.latitude/longitude` (`:48-49`) are not range-limited (-90..90 / -180..180).
- `expenseSchema.currency` (`:53`) is accepted but **ignored on create** (`expense.service.ts:52-53`) while **persisted on update** because `...payload` is spread into the repository (`expense.service.ts:135-139`, client sends it at `expense-form.tsx:183`).
- `loginSchema` does not trim/lowercase the username, while the profile form (`edit-profile-dialog.tsx:27-32`) does lowercase. `inviteSchema` does not normalize either, so a lookup by exact username (`bucket.service.ts:178`) is case-sensitive.
- `expenseSchema.paidAt` uses `z.iso.datetime()`; the client converts via `toUtcIsoString` (`datetime.ts:6-8`), so this works, but the contract is implicit.
- `budgetUpdateSchema` permits `{}`, which `budget.service.ts:207-213` treats as a no-op read.
- `createApiKeySchema` trims, but the resulting name is stored by the service as-is (`api-key.service.ts:102`) — fine, but only because the controller parsed.

### 4.6 Endpoints with no schema at all

- `PATCH /api/auth/credentials` — body only hand-checked (`auth.service.ts:85-143`), password length unenforced.
- `POST /api/auth/google/start` — `{ mode, redirectPath }` parsed by `typeof` checks in `google.controller.ts:10-29`.
- `GET /api/auth/check-username` — query string only.
- `GET /api/export` — `type` manually checked.
- `GET /api/uploads/signature` — `publicId` unvalidated.
- `GET /api/categories/[id]/stats` — `from`/`to` strings.
- All `[id]` routes — params.
- `GET /api/auth/callback/google` — OAuth query params (state is DB-checked).

---

## 5. Duplication

1. **Client vs server schemas**
   - `login-form.tsx:27-34` vs `validators.ts:14-17` — same rules, different messages, client trims.
   - `expense-form.tsx:42-49` vs `validators.ts:39-55` — different field sets and constraints.
   - `credentials-form.tsx:23-26` / `edit-profile-dialog.tsx:25-36` have no server Zod counterpart; the server re-implements the same rules by hand.
2. **Hand-written types instead of `z.infer`:** `src/constants/types/*.ts` (`LoginPayload`, `CreateExpensePayload`, `CreateBudgetPayload`, `ExpenseFilterCriteria`, `DateFilter`, `BucketSelection`, …) mirror schema outputs manually. Only `LoginInput` is inferred, and it is unused.
3. **Near-identical wrapper schemas:** `chartOverviewSchema` (`:193`), `categoryDistributionSchema` (`:189`) and `bucketStatsSchema` (`:207`) are all `{ filterCriteria?: expenseFilterSchema }`; `distributionSchema` (`:197`) overlaps `categoryDistributionSchema` and is unused; `categoryStatsSummarySchema` serves two different endpoints (`category.service.ts:47` and `:260`).
4. **`budgetUpdateSchema` is effectively `budgetSchema.partial()`** (`validators.ts:219-225`).
5. **Filter-selection unions** `bucketSelectionSchema` and `ownerSelectionSchema` are byte-for-byte identical (`:86-93` vs `:95-102`).
6. **Constants duplicated across layers:** username limits appear in `constants/validation.ts:5-6`, `validators.ts:15,63`, `login-form.tsx:31-32`, `edit-profile-dialog.tsx:31-32`, `auth.service.ts:116-118`, `google-identity.service.ts:68-69`. Pagination limits appear in `constants/validation.ts:12-14` (unused) and `validators.ts:113-114`.
7. **Schemas imported across layers:** `validators.ts` is imported by controllers (`api-key`, `preference`) and services (`auth`, `expense`, `category`, `bucket`, `budget`, `audit`). That is fine as a shared module, but it means the "owner" of validation is ambiguous.
8. **Dead exports:** `distributionSchema` (`validators.ts:197`) and `LoginInput` (`:227`).

---

## 6. Error handling

### 6.1 How `ZodError` maps

`src/lib/api-response.ts:13-25`:

```ts
if (error instanceof ZodError) {
  return NextResponse.json(
    {
      success: false,
      error: {
        message: VALIDATION_ERRORS.GENERIC, // "Validation Error"
        code: ERROR_NAMES.VALIDATION_ERROR,  // "ValidationError"
        details: error.flatten(),
      },
    },
    { status: 400 },
  );
}
```

- Every route catches and calls `errorResponse`, so a `ZodError` thrown in a service becomes a 400. Verified for all 22 parse sites: each is reachable from a route with `try/catch` (all 44 route files have one).
- `flatten()` is top-level oriented; nested issues (e.g. `filterCriteria.date.from`) land as message arrays under `fieldErrors.filterCriteria`, which is less useful than `z.treeifyError`.
- The generic message discards the specific issue text; clients rely on `details`.

### 6.2 Paths where a validation-class error becomes 500

| Cause | Where | Result |
| --- | --- | --- |
| Malformed/empty JSON body | 14 unguarded `request.json()` calls (§4.1) | `SyntaxError` → 500 |
| Missing query value | `check-username/route.ts:12-14` explicitly wraps `new Error(...)` | 500 (should be 400) |
| Invalid date strings | `category.controller.ts:49-50` → `category.service.ts:221-222` | `Invalid Date` → MongoDB error → 500 (or wrong data) |
| Mongoose `CastError` | any repository path without `isValid` guard (e.g. `bucket.repository.ts:105,122,129,158` after guards; `budget.repository.ts:39,48,53` are guarded) | 500 |
| Mongoose `ValidationError` | model constraints that Zod doesn't mirror (e.g. `Expense.paidAt` required) | 500 |
| Duplicate key (`MongoServerError` code 11000) | `category.repository.ts:21-24` create (only `ensureCategoryInBucket` catches it, `:52-59`); user username race | 500 |
| `TypeError` | `auth.service.ts:106,114` when body fields are not strings | 500 |
| Non-Zod `Error` from services | `export.service.ts:14` throws `AppError` (good); `fx` failures are swallowed | mostly 500 |

### 6.3 Other error-handling observations

- `errorResponse`'s 500 branch (`api-response.ts:41-50`) returns `error.message` verbatim to the client. That can leak Mongo/BSON internals, stack-adjacent messages, or field names. It also has no `code` field, so clients cannot distinguish a 500 cause.
- `AppError` (`src/lib/errors.ts:3-15`) carries `statusCode`, `code` and `details`, and maps cleanly. It is the right escape hatch but is used inconsistently (e.g. `export.service.ts:14` throws `AppError(..., 400)` with no code; `auth.service.ts:108,120` uses `INVALID_INPUT`).
- Mongoose `ValidationError` has `name === "ValidationError"`, which is *not* checked anywhere. A one-line check would convert it to 400 with `error.errors` details.
- `auth/callback/google/route.ts:52-72` deliberately handles its own errors and redirects; this is the one route that does not rely on `errorResponse`. It is correct, though `flowPurpose` swallows all DB errors (`:10-15`).

---

## 7. Prioritized issues

### P0 — user input can produce 500s or bypass checks

| # | File:line | Issue | Recommended fix |
| --- | --- | --- | --- |
| 1 | 14 `request.json()` sites (§4.1) | Malformed JSON → `SyntaxError` → 500 | Read body via a helper that catches and throws `AppError(VALIDATION_ERRORS.INVALID_REQUEST, 400, ERROR_CODES.INVALID_INPUT)`, or `.catch(() => ({}))` plus a schema that rejects `{}` |
| 2 | `auth.service.ts:85-143` (`auth.controller.ts:36`) | Credentials body is unvalidated; non-string fields throw `TypeError`; password length unenforced | Add `updateCredentialsSchema` in `validators.ts` (`name? 1..80`, `username?` regex/length, `password? >=8`), parse in controller, drop manual checks |
| 3 | `check-username/route.ts:12-14` | Missing `username` returns 500 | Use a query schema and throw/return a 400 `AppError` |
| 4 | `category.controller.ts:49-50` → `category.service.ts:221-222` | `from`/`to` are unvalidated strings → `Invalid Date` into MongoDB | `z.iso.datetime()` (or fixed date) schema on the query params; reject with 400 |
| 5 | `api-response.ts:41-50` | Only `ZodError`/`AppError` map to 4xx; Mongoose/Cast/BSON/Syntax errors become 500 and leak messages | Add branches for `SyntaxError` (400), Mongoose `ValidationError` (400, with details), `CastError` (400), duplicate key 11000 (409); return a generic message for unknown 500s and log the real one |

### P1 — inconsistent contracts and weak validation

| # | File:line | Issue | Recommended fix |
| --- | --- | --- | --- |
| 6 | controllers with `context.params` (22 sites) | No param format validation; safety depends on repository guards | Add `objectIdParamSchema` and parse `{ id, userId }` once in each controller (or a shared `parseParams` helper) |
| 7 | `validators.ts:31, 42-43, 48-49, 45, 212` | Ids/URLs/coordinates are loosely typed | Reuse `objectIdString` for ids, `z.url()` (or a Cloudinary allowlist) for images, `z.number().min(-90).max(90)` / `min(-180).max(180)` for location |
| 8 | `expense.service.ts:52-53` vs `:92,135-139` | `currency` ignored on create but persisted on update | Remove `currency` from the update schema (derive from preference) or document/implement the same rule on both paths |
| 9 | `budget.service.ts:148,216` | Moving/changing a budget can hit the unique index `{ bucketId, period, categoryId }` (`models/Budget.ts:37`); only create catches code 11000 (`budget.service.ts:135-140`), so update returns 500 | Catch duplicate-key errors in the update path (or centrally in `errorResponse`) and return 409 `BUDGET_ERRORS.ALREADY_EXISTS` |
| 10 | `loginSchema` (`validators.ts:14-17`) vs `USERNAME_MIN_LENGTH` | 6 vs 4; no trim/lowercase | Single source: import constants, `.trim().toLowerCase()`, align with `USERNAME_REGEX` |
| 11 | `inviteSchema` (`:62-64`) | No normalization/regex; exact-case lookup at `bucket.service.ts:178` | `.trim().toLowerCase()` + `USERNAME_REGEX`, reuse a shared `usernameSchema` |
| 12 | `bucketSchema`/`categorySchema` reused for update (`bucket.service.ts:130`, `category.service.ts:120`) | Update requires all create fields | Add explicit update schemas (or `.partial()` plus per-field intent) |
| 13 | `upload.controller.ts:8` → `cloudinary/server.ts:40` | `publicId` unvalidated into a signed upload | Validate `publicId` (allowed chars, max length) or drop the parameter |
| 14 | `src/models/*.ts` | Mongoose duplicates Zod with drift | Make Mongoose the persistence layer only (minimal required/ref), keep business limits in Zod, or generate both from one source; add a test that model enums and Zod enums match |
| 15 | `env.ts:7,13,8` | `DATABASE_URL`/`NEXT_PUBLIC_API_URL` not URL-checked; JWT secret weak | `z.url()` for URLs, stronger JWT minimum/entropy check, document required Google vars |

### P2 — duplication, dead code, coverage

| # | File:line | Issue | Recommended fix |
| --- | --- | --- | --- |
| 16 | `login-form.tsx:27-34`, `expense-form.tsx:42-49`, `credentials-form.tsx:23-26`, `edit-profile-dialog.tsx:25-36` | Client schemas duplicate server rules | Extract isomorphic schemas into a shared module (e.g. `src/lib/schemas/`) imported by both client and server; keep server-only refinements separate |
| 17 | `constants/types/*.ts` vs `validators.ts` | Hand-written types mirror schema outputs | Derive payload/filter types with `z.infer` from the shared schemas |
| 18 | `validators.ts:189-209` | Four near-identical filter-wrapper schemas | Compose from a single `filterRequestSchema(filterSchema)` factory |
| 19 | `validators.ts:219-225` | `budgetUpdateSchema` duplicates `budgetSchema` | `budgetSchema.partial()` or a shared base |
| 20 | `validators.ts:86-93` vs `:95-102` | Identical unions | One `presetSelectionSchema` parameterized by extra presets |
| 21 | `validators.ts:197,227` | Unused exports | Remove or wire up (`distributionSchema` suggests a missing endpoint/validator) |
| 22 | `constants/validation.ts:12-14` | Unused pagination constants | Use them inside `validators.ts:112-115` |
| 23 | `test/lib/` | No validator tests | Add unit tests for every exported schema (happy path, boundaries, defaults, refinements) and route-level 400 tests |
| 24 | `lib/api/client.ts:55-66` | Responses cast, never validated | Optionally validate responses with the same schemas in dev, or generate types from schemas |
| 25 | `lib/jwt.ts:16-21` | JWT payload cast to `AuthUser` | Add `authUserSchema.safeParse` and throw 401 on mismatch |

---

## 8. Suggested target policy

**Principle:** validate once, at the boundary that owns the data, with shared schemas; keep business rules in services.

### Layer responsibilities

1. **Route handlers (HTTP boundary)** stay thin but own transport concerns:
   - Parse `request.json()`, `searchParams` and `params` with Zod before calling the controller.
   - Return `400` for malformed JSON, `422`/`400` for schema failures, `400` for bad params.
   - Pass *typed, parsed* values into controllers.
2. **Controllers** translate HTTP → service input. They may parse when the route doesn't (e.g. cookie-auth concerns), but should not re-derive validation. Prefer a shared `parseRequest(request, { body, query, params })` helper so all routes behave identically.
3. **Services** accept typed inputs (`z.infer<...>`), and validate only *business invariants* that need DB state (membership, ownership, uniqueness, category-in-bucket, budget period conflicts). They should not re-parse transport shapes.
4. **Repositories** accept typed ids (`Types.ObjectId` or branded strings) and never raw request strings. Keep Mongo errors from leaking: map duplicate key/cast errors to `AppError` at the repository boundary.
5. **Models** are persistence definitions. Do not rely on Mongoose validation as the API contract; if model constraints exist, map `ValidationError` to 400 in `api-response.ts`.
6. **Config** keeps `envSchema` as the single source. Make it strict (`z.url()`, required-in-production refinements).
7. **Client** imports isomorphic schemas for forms and (ideally) response parsing. Forms without resolvers (`bucket-form.tsx`, `category-form.tsx`) get schemas too.

### Schema organization

```
src/lib/schemas/
  common.ts        # objectId, username, currency, pagination, dateFilter
  auth.ts          # login, updateCredentials  (isomorphic)
  expense.ts       # expense create/update, filters
  bucket.ts
  category.ts
  budget.ts
  audit.ts
  api-key.ts
  env.ts           # or keep in config/env.ts
```

- One schema per operation (`createExpenseSchema`, `updateExpenseSchema`) rather than one schema reused for both.
- Export `z.infer` types and use them in `constants/types` instead of parallel interfaces.
- Reuse primitives (`objectIdString`, `usernameSchema`, `currencySchema`) everywhere.
- Keep `SUPPORTED_CURRENCIES`, sort fields and preset enums imported from `constants/` so Zod and the UI cannot drift.

### Conventions

- All route params are 24-hex object ids: `z.string().regex(/^[0-9a-fA-F]{24}$/)`.
- All JSON bodies go through `parseJsonBody(request, schema)`; never bare `request.json()`.
- `errorResponse` handles `ZodError` (400), `AppError`, Mongoose `ValidationError` (400), `CastError` (400), duplicate key (409), `SyntaxError` (400), and a generic 500 that logs internally but returns a safe message.
- Every schema has a test in `test/lib/schemas/`; every mutating route has at least one 400 test.

### Migration order

1. Fix `api-response.ts` error mapping (P0 #5) and add `parseJsonBody` (P0 #1).
2. Add `updateCredentialsSchema` (P0 #2) and query schemas for `check-username` / category stats (P0 #3-4).
3. Add `objectIdParamSchema` to all `[id]` controllers (P1 #6).
4. Tighten the existing id/URL/coordinate fields (P1 #7) and split create/update schemas (P1 #12).
5. Extract shared isomorphic schemas and replace duplicated types with `z.infer` (P2 #16-17).
6. Add validator tests (P2 #23).
