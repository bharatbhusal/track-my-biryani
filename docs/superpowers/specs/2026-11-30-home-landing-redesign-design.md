# Home landing redesign — design

## Intent

Replace the thin `/home` marketing page with a real landing page that says what
Track My Biryani is, shows its major features, carries the app logo, and sends
visitors to login. Temporary work happens on the existing `/home` route; the
authenticated `/dashboard` is untouched. User clarified this replaces `/home`,
not `/dashboard`.

## Goals

- Explain the product in one sentence: expense tracking with categories,
  shared buckets, budgets and spending analytics.
- Show 4 real, expense-only features grounded in `dashboard-overview.tsx`,
  the API docs and the UX doc.
- Prominent login/get-started links to `/auth/login`; app logo in the nav and hero.
- Responsive from 375px phone to 1440px desktop; light and dark via existing
  CSS variables.

## Non-goals / anti-goals

- No income, savings, investment or net-worth claims — the app has none.
- No invented user counts, ratings or testimonials.
- No live personal spend data on a public page; no API calls, no auth, no client
  state beyond what is already in the root layout.
- No fabricated product screenshots; the hero mockup is illustrative HTML
  labelled as a preview.

## Constraints

- Next.js 16 App Router server component; push interactivity down.
- Tailwind 4 utilities, existing `--color-*` tokens, `Card`/`Button`, Phosphor
  icons (`@phosphor-icons/react` is installed).
- Prettier config: 2 spaces, double quotes, semicolons, 100 cols, LF.
- No new dependencies.

## Approaches

| Approach | Tradeoff | Decision |
| --- | --- | --- |
| A: static, self-contained page | Fast, safe, no data leaks, easy to relocate | Chosen |
| B: live-data teaser | Faithful numbers, but client state + loading/error + privacy work on a public page | Rejected |
| C: dark blue glassmorphism | Bold, but breaks the app's warm ink/cream identity and light/dark tokens | Rejected |

## Design

One server component file, `src/app/home/page.tsx`, with small local helpers:

1. **Nav** — logo + wordmark left; "Features", "How it works" anchors and
   "Log in" right; primary "Get started" CTA to `/auth/login`.
2. **Hero** — left: eyebrow, headline, plain-language subhead, two CTAs, a
   short reassurance line. Right: an HTML dashboard preview card mirroring the
   real dashboard (date range chips, spend stat, category distribution bars,
   stacked trend bars) using illustrative numbers.
3. **Feature grid** — four cards: quick expense logging (amount, category,
   date, notes, photo, location); categories and shared buckets; budgets per
   bucket/category with periods; analytics and JSON export.
4. **How it works** — three steps: log an expense, organize it, review trends.
5. **Closing CTA + footer** — login link, logo, no invented social proof.

Iconography: Phosphor SVG icons, `aria-hidden` beside visible labels. Visible
focus rings, hover states, `prefers-reduced-motion` respected by using CSS
transitions only. Layout: single column on phones, two-column hero and 2x2
feature grid from `md`, capped container width on desktop.

## Left to builder

Nothing. Verify with `npm run lint`, `npx prettier --check`, and `npm run build`.
