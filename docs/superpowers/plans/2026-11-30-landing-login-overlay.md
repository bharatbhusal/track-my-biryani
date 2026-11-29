# Landing login overlay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/` the public landing page and replace the dedicated login page with a glassmorphic sign-in modal over it.

**Architecture:** The landing page moves out of the `(main)` route group into `src/app/page.tsx` and reads `login`, `next` and `oauthError` from `searchParams`. A small client component wraps the existing `LoginForm` in Radix Dialog, so Radix owns focus trapping, Escape and outside-click close while the server page owns the marketing copy. `proxy.ts` and every auth entry point redirect into `/?login=1` with the original `next`/`oauthError` preserved.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, Radix Dialog (already installed), Phosphor icons, Prettier/ESLint.

**Spec:** `docs/superpowers/specs/2026-11-30-landing-login-overlay-design.md`

## Global Constraints

- Next.js 16 App Router; no new dependencies.
- Use existing `--color-*` / `--shadow-*` tokens; glass surface uses 10–20px backdrop blur and a 1px border; verify text contrast in both themes.
- Query parameter names are exactly `login=1`, `next` and `oauthError`.
- Signed-in visitors requesting `/` are still redirected to `/dashboard`.
- Landing copy stays expense-only; no income, savings, investment or net-worth claims.
- Prettier: 2 spaces, double quotes, semicolons, 100 cols, LF.
- Repo-wide `npm run lint` has pre-existing errors outside this change; verify with `npx eslint <touched-files>`.

## Review Focus

- Signed-in visitor at `/` must go to `/dashboard`, not the landing page — integration test with a decoded-future `tmb_auth` cookie.
- Protected-route redirect to login must keep `next`, and OAuth error redirects must keep `oauthError` — Task 1 runtime test.
- Modal must block the landing page, restore interactivity on close, and support Escape/outside click — Task 2 static assertions plus final browser-aware review (no browser harness in repo).
- No Log in button should remain on the landing page, and all remaining CTAs must open `/?login=1` — Task 2 static assertions.
- 375px width and dark theme must not overflow or lose contrast — code/token review; no screenshot harness in repo.

---

### Task 1: Route and redirect plumbing

**Files:**
- Modify: `src/proxy.ts`
- Modify: `src/app/sitemap.ts`
- Modify: `src/app/robots.ts`
- Modify: `src/features/more/more-page.tsx`
- Modify: `src/app/(main)/profile/page.tsx`
- Modify: `src/app/api/auth/callback/google/route.ts`
- Test: `.superpowers/sdd/2026-11-30-landing-login-overlay/auth-routing.mjs`

**Interfaces:**
- Consumes: `AUTH_COOKIE` and `PROTECTED_ROUTES` from `src/lib/constants.ts`.
- Produces: unauthenticated `/auth/login` redirects to `/?login=1` with `next`/`oauthError` preserved; `/home` redirects to `/`; unauthenticated `/` is allowed through to the page; authenticated `/` goes to `/dashboard`.

- [ ] **Step 1: Write the failing runtime smoke test**

Create `auth-routing.mjs` using `fetch` against `process.env.BASE_URL ?? "http://localhost:3101"` with `redirect: "manual"`. Assert:
  - `/home` responds 307/308 with `location` pathname `/`.
  - `/auth/login?next=%2Fdashboard` unauthenticated redirects to a pathname `/` whose search contains `login=1` and `next`.
  - `/auth/login?oauthError=failed` unauthenticated redirects to a pathname `/` whose search contains `login=1` and `oauthError=failed`.
  - `/` unauthenticated does not redirect to `/home`.
  - `/` with a `tmb_auth` cookie whose JWT payload has a future `exp` redirects to `/dashboard`.

- [ ] **Step 2: Start a dev server on port 3101 and confirm the test fails**

Run `PORT=3101 npm run dev` in the background, then `node .superpowers/sdd/2026-11-30-landing-login-overlay/auth-routing.mjs`. Expected: FAIL on the first redirect assertion.

- [ ] **Step 3: Implement the routing changes**

In `src/proxy.ts`: change the `/home` branch to redirect to `/`; change the `/` branch so a valid token redirects to `/dashboard` and no token calls `NextResponse.next()`; change the unauthenticated `AUTH_PAGES` branch to redirect to `/?login=1`, copying `next` and `oauthError` from the incoming search params. Keep the matcher entry for `/home`.

In `src/features/more/more-page.tsx` change both `/auth/login` targets to `/?login=1`. In `src/app/(main)/profile/page.tsx` change `redirect("/auth/login")` to `redirect("/?login=1")`. In `src/app/api/auth/callback/google/route.ts` change the non-link failure target from `/auth/login` to `/?login=1` and replace the `new URL(`${target}?oauthError=${key}`, request.url)` construction with a `URL` whose `searchParams.set("oauthError", key)` is called, so the result is `/?login=1&oauthError=<key>`. In `src/app/sitemap.ts` replace the `/auth/login` entry with the base URL; in `src/app/robots.ts` remove `/home` from `disallow`.

- [ ] **Step 4: Run the test to verify it passes**

Run `node .superpowers/sdd/2026-11-30-landing-login-overlay/auth-routing.mjs`. Expected: all assertions pass. Note: the unauthenticated `/` check only asserts the absence of a `/home` redirect, since the landing page itself lands in Task 2.

- [ ] **Step 5: Format, lint and commit**

Run `npx prettier --write` on the six touched source files and `npx eslint` on them. Commit with message `fix: route public landing at / and reopen login as overlay`.

### Task 2: Landing page at `/` and glass login overlay

**Files:**
- Create: `src/app/page.tsx` (content moved from `src/app/home/page.tsx`)
- Create: `src/components/auth/login-overlay.tsx`
- Delete: `src/app/(main)/page.tsx`, `src/app/home/page.tsx`, `src/app/auth/login/page.tsx`, `src/app/auth/layout.tsx`
- Modify: `src/features/auth/login-form.tsx`
- Test: `.superpowers/sdd/2026-11-30-landing-login-overlay/landing-overlay.mjs`

**Interfaces:**
- Consumes: `LoginForm({ nextPath?: string; oauthError?: string; className?: string })` from `src/features/auth/login-form.tsx`; `@radix-ui/react-dialog`; `Button`, `Link`.
- Produces: default export `HomePage({ searchParams }: { searchParams: Promise<{ login?: string; next?: string; oauthError?: string }> })`; `LoginOverlay({ open, nextPath, oauthError }: { open: boolean; nextPath?: string; oauthError?: string })`.

- [ ] **Step 1: Write the failing static smoke test**

Create `landing-overlay.mjs` that reads the source files and asserts:
  - `src/app/page.tsx` exists and contains the hero headline `Where your money goes, in plain sight.`
  - `src/app/home/page.tsx`, `src/app/(main)/page.tsx`, `src/app/auth/login/page.tsx` and `src/app/auth/layout.tsx` do not exist.
  - `src/app/page.tsx` contains no `Log in` text and every auth CTA uses `/?login=1`.
  - `src/components/auth/login-overlay.tsx` imports `@radix-ui/react-dialog`, renders `Dialog.Title`, `Dialog.Overlay` and `Dialog.Content`, and calls `router.replace("/")` when the dialog closes.
  - `src/features/auth/login-form.tsx` contains `Start tracking in seconds` and accepts `className`.

- [ ] **Step 2: Run the test to verify it fails**

Run `node .superpowers/sdd/2026-11-30-landing-login-overlay/landing-overlay.mjs`. Expected: FAIL because `src/app/page.tsx` does not exist.

- [ ] **Step 3: Move the landing page and delete the old routes**

Move the current `src/app/home/page.tsx` content to `src/app/page.tsx`, change the home logo link to `/`, and change every `/auth/login` CTA to `/?login=1`. Remove all nav, mobile and footer Log in links. Make the default export async with the `searchParams` signature above and render `<LoginOverlay open={login === "1"} nextPath={next} oauthError={oauthError} />` after the footer. Keep the existing `metadata` export on the page. Delete the four obsolete route files listed above.

- [ ] **Step 4: Build the glass overlay**

Create `src/components/auth/login-overlay.tsx` as a client component. Use `Dialog.Root open={open} onOpenChange={(nextOpen) => { if (!nextOpen) router.replace("/"); }}`, `Dialog.Portal`, a dimmed/blurred `Dialog.Overlay` (`fixed inset-0 bg-black/45 backdrop-blur-sm`), and `Dialog.Content` centered with `max-w-md`, `rounded-2xl`, `border border-[var(--color-border)]`, `bg-[var(--color-surface)]/85`, `backdrop-blur-xl`, `shadow-[var(--shadow-modal)]` and token text colours. Include a visible close button with `aria-label="Close sign in"`, `Dialog.Title` reading `Start tracking in seconds`, a short `Dialog.Description`, and `<LoginForm nextPath={nextPath} oauthError={oauthError} className="w-full border-0 bg-transparent p-0 shadow-none backdrop-blur-none" />`. Keep all interactive sizes at least 44px and preserve visible focus rings.

- [ ] **Step 5: Update the form copy and className**

Add the optional `className` prop to `LoginForm` and merge it into its root `Card` via the existing `cn` helper. Change the eyebrow to `Get started`, the heading to `Start tracking in seconds`, and the subheading to text that says Google sign-in creates an account automatically. Keep the existing fields, validation, Google button, OAuth error toast and password toggle unchanged.

- [ ] **Step 6: Run the test, format, lint and build**

Run the static smoke test, then `npx prettier --write` on the touched files, `npx eslint` on them, and `npm run build`. Expected: all pass; `/` is listed as a dynamic route because it reads `searchParams`, and `/home` and `/auth/login` are absent. Commit with message `feat: open sign in as glass overlay on landing page`.

### Integration verification (orchestrator, after both tasks merge)

- Start `PORT=3103 npm run dev` and fetch `/` unauthenticated: status 200, contains `Where your money goes`, contains no `Log in` text, contains `/?login=1` and the overlay title.
- Fetch `/?login=1&oauthError=failed`: status 200 and the page still renders the overlay shell.
- Fetch `/home` with `redirect: "manual"`: 307/308 to `/`.
- Fetch `/auth/login?next=%2Fdashboard` with `redirect: "manual"`: 307/308 to `/?login=1&next=...`.
- Run `npx prettier --check` and `npx eslint` on all touched files plus `npm run build`.
