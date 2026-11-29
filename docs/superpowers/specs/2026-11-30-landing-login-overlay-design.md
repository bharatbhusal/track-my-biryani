# Landing login overlay — design

## Intent

Make `/` the public landing page, remove the dedicated `/auth/login` page and its Log in buttons, and open sign-in as a glassmorphic modal over the landing page. The reason: the two landing CTAs currently lead to the same page, and the login page's desktop layout is awkward.

## Goals

- `/` serves the landing page for signed-out visitors; `/home` redirects there. Signed-in visitors hitting `/` still go to `/dashboard`, as today.
- Only the "Get started" / "Start tracking" CTAs open the overlay. The nav, mobile and footer Log in links are removed.
- The overlay is a true modal: landing page dimmed and non-interactive, only the card interactive, outside click and Escape close it, focus moves into the card and returns to the trigger.
- Existing auth flows keep working: protected-route redirects with `next`, Google OAuth callback errors, logout, and profile's unauthenticated redirect.
- Responsive from 375px to desktop, light and dark themes, reduced motion, visible focus, contrast-checked glass surface.

## Non-goals / anti-goals

- No signup backend or new registration route: Google sign-in still auto-creates the account.
- No changes to `/dashboard` or authenticated app pages beyond links that point at login.
- No new dependencies; no income/savings copy on the landing page.

## Constraints

- Next.js 16 App Router, Tailwind 4 with existing `--color-*` / `--shadow-*` tokens, Radix Dialog already installed, Phosphor icons.
- Landing page stays a server component; only the dialog shell is a client component. Existing `LoginForm` is reused as-is except for heading/copy.
- Prettier: 2 spaces, double quotes, semicolons, 100 cols, LF.

## Approach: URL-driven overlay at `/`

- Replace `src/app/(main)/page.tsx` (the `/` redirect inside the app-shell group) with `src/app/page.tsx` holding the current landing page. Delete `src/app/home/page.tsx` and the now-unused `/auth` page + layout.
- The root page reads `searchParams` (`login`, `next`, `oauthError`) and renders `<LoginOverlay open={...} />`. CTAs link to `/?login=1`; closing the dialog replaces the URL with `/`.
- `LoginOverlay` is a small client component built on `@radix-ui/react-dialog`: dimmed/blurred `Overlay`, glass `Content` (translucent token surface, 1px border, 10–20px backdrop blur, `--shadow-modal`), `DialogTitle` with "Start tracking in seconds", and the existing `LoginForm` inside. Radix supplies focus trap, Escape, outside-click close and `aria-modal`.
- `src/proxy.ts`: `/home` redirects to `/`; unauthenticated `/auth/login` redirects to `/?login=1` preserving `next` and `oauthError`; signed-in `/auth/login` still goes to `/dashboard`. Update matcher and robots/sitemap accordingly.
- Update remaining auth entry points (`more-page.tsx`, profile redirect, Google callback error redirect) to target `/?login=1` directly.

## What's left to the builder

- Exact Tailwind utilities for the glass card and its dark-theme contrast.
- Whether the root page keeps `metadata` on the page itself (it does, moved with the markup).
