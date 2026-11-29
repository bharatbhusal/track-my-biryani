# Home Landing Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the thin `/home` page with a responsive marketing page that explains Track My Biryani, shows its expense-only features, uses the app logo, and links to login.

**Architecture:** One Next.js App Router server component in `src/app/home/page.tsx` with small local helpers. No API calls, no client components, no new dependencies. Visual language comes from the app's existing CSS variables, `Card`/`Button`, and Phosphor icons; the hero preview mirrors the shapes in `DashboardOverview` with illustrative numbers.

**Tech Stack:** Next.js 16.2, React 19, Tailwind CSS 4, TypeScript 5, `@phosphor-icons/react`, Prettier 3.

**Spec:** `docs/superpowers/specs/2026-11-30-home-landing-redesign-design.md`

## Global Constraints

- Expense tracking only: no income, savings, investment or net-worth copy.
- No invented user counts, ratings or testimonials.
- No live personal data, no API calls, no auth on the public page.
- Reuse `--color-*` CSS variables so light and dark themes both work.
- Formatter config: 2 spaces, double quotes, semicolons, 100-column print width, LF.
- No new dependencies.

## Review Focus

- 375px phone: hero, preview and feature grid must not overflow horizontally — verified by a 375px viewport render.
- 1440px desktop: content stays in a capped container, hero becomes two columns — verified by a desktop render.
- Dark theme: text and borders read against `var(--color-bg)` — verified by rendering with `.dark`.
- Reduced motion: no animation that needs disabling — only CSS hover transitions are used.
- Expensive claims: no income or fabricated social proof appears anywhere in the copy — verified by reading the final file.

---

### Task 1: Replace the `/home` landing page

**Files:**
- Modify: `src/app/home/page.tsx`

**Interfaces:**
- Consumes: `next/image`, `next/link`, `@/components/ui/card`, `@/components/ui/button`, `@phosphor-icons/react`.
- Produces: default export `HomePage()`; metadata `title`, `description`, `openGraph`, `twitter` for the page.

- [ ] **Step 1: Replace `src/app/home/page.tsx` with the new server component**

Implement the sections in order: nav (logo + wordmark, anchor links, login link, get-started CTA); hero (eyebrow, headline, subhead, CTAs, illustrative dashboard preview with date chips, total-spend stat, category distribution bars, stacked trend bars); four feature cards (log expenses, categories and buckets, budgets, analytics and export); three-step "how it works"; closing CTA with login link; footer with logo. Use Phosphor SVG icons with `aria-hidden`, semantic `<header>/<main>/<section>/<footer>`, and responsive Tailwind breakpoints (`md`, `lg`).

- [ ] **Step 2: Format and lint the touched file**

Run: `npx prettier --write src/app/home/page.tsx && npm run lint`
Expected: Prettier reports the file unchanged; ESLint exits 0.

- [ ] **Step 3: Verify the route and the copy**

Run: `npm run build`
Expected: build succeeds and `/home` is listed as a static route.

Run: `npm run dev` in the background, then `curl -s http://localhost:3000/home | grep -o 'Track My Biryani\|Log in\|Where your money goes' | sort -u`
Expected: the headline and login link text are present in the server-rendered HTML.

- [ ] **Step 4: Commit**

```bash
git add src/app/home/page.tsx docs/superpowers/specs/2026-11-30-home-landing-redesign-design.md docs/superpowers/plans/2026-11-30-home-landing-redesign.md
git commit -m "feat: redesign the public home landing page"
```
