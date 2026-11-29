import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChartLineUp,
  DownloadSimple,
  Gauge,
  ImageSquare,
  MapPin,
  Receipt,
  Stack,
  Tag,
} from "@phosphor-icons/react/ssr";

import { LoginOverlay } from "@/components/auth/login-overlay";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const title = "Track Your Spending";
const description =
  "A simple expense tracker for everyday spending. Log expenses, organize them, and see where your money goes.";

export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Track My Biryani",
    type: "website",
    locale: "en_US",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Track My Biryani" }],
  },
  twitter: { card: "summary_large_image", title, description },
};

const features = [
  {
    icon: Receipt,
    title: "Log an expense in seconds",
    description:
      "Add an amount, category and date. Attach a photo from your camera and pin a location when it helps you remember.",
  },
  {
    icon: Tag,
    title: "Categories and shared buckets",
    description:
      "Make your own categories with colours and emojis, then group spending into buckets for trips or a household.",
  },
  {
    icon: Gauge,
    title: "Budgets with a clear limit",
    description:
      "Set weekly, monthly or yearly spending limits per bucket or category and see where you stand.",
  },
  {
    icon: DownloadSimple,
    title: "Analytics you can read",
    description:
      "Category breakdowns, stacked spend charts and date ranges from a day to a year. Export your data as JSON anytime.",
  },
];

const steps = [
  {
    number: "01",
    icon: Receipt,
    title: "Log what you spent",
    description:
      "Capture the receipt while it is fresh — amount, date, category and a note if you need one.",
  },
  {
    number: "02",
    icon: Stack,
    title: "Give it a place",
    description:
      "Sort it into a category or a shared bucket so personal and group spending stay separate.",
  },
  {
    number: "03",
    icon: ChartLineUp,
    title: "See the pattern",
    description:
      "Switch the range from a day to a year and watch the totals, charts and breakdowns follow.",
  },
];

const categories = [
  { name: "Food", amount: "₹8,420", share: 41, color: "var(--chart-1)" },
  { name: "Travel", amount: "₹5,180", share: 25, color: "var(--chart-2)" },
  { name: "Bills", amount: "₹4,300", share: 21, color: "var(--chart-1)" },
  { name: "Other", amount: "₹2,640", share: 13, color: "var(--chart-2)" },
];

const trend = [
  [18, 28],
  [26, 34],
  [20, 42],
  [32, 30],
  [24, 48],
  [30, 38],
  [22, 52],
  [28, 36],
];

function DashboardPreview() {
  return (
    <Card
      role="img"
      aria-label="Preview of the spending dashboard: total spend for the month, a category breakdown and a stacked spending trend"
      className="overflow-hidden p-0 shadow-[var(--shadow-elevated)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[var(--chart-1)]" />
          <span className="text-xs font-semibold">Overview</span>
        </div>
        <div className="flex items-center gap-0.5 rounded-lg bg-[var(--color-surface-muted)] p-1">
          {["Day", "Week", "Month", "Year"].map((range) => (
            <span
              key={range}
              className={
                range === "Month"
                  ? "rounded-md bg-[var(--color-surface)] px-2 py-1 text-[11px] font-medium shadow-sm"
                  : "px-2 py-1 text-[11px] text-[var(--color-muted)]"
              }
            >
              {range}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--color-muted)]">Total spend</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">₹20,540</p>
          </div>
          <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-[11px] text-[var(--color-muted)]">
            This month
          </span>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium">Category breakdown</p>
          <div className="space-y-2">
            {categories.map((category) => (
              <div
                key={category.name}
                className="grid grid-cols-[4rem_1fr_3.5rem] items-center gap-2 text-[11px]"
              >
                <span className="truncate text-[var(--color-muted)]">{category.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${category.share}%`, backgroundColor: category.color }}
                  />
                </span>
                <span className="text-right tabular-nums">{category.amount}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium">Spending trend</p>
          <div className="flex h-24 items-end gap-1.5 sm:gap-2">
            {trend.map(([lower, upper], index) => (
              <div key={index} className="flex h-full flex-1 flex-col justify-end gap-0.5">
                <div
                  className="w-full rounded-t-sm bg-[var(--chart-2)] opacity-80"
                  style={{ height: `${upper}%` }}
                />
                <div
                  className="w-full bg-[var(--chart-1)] opacity-80"
                  style={{ height: `${lower}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-[var(--color-muted)]">
            <span>Week 1</span>
            <span>Week 2</span>
            <span>Week 3</span>
            <span>Week 4</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string; next?: string; oauthError?: string }>;
}) {
  const { login, next, oauthError } = await searchParams;

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 z-50 pointer-events-none"
        style={{
          height: "env(safe-area-inset-top, 0px)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          maskImage: "linear-gradient(to bottom, black 60%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent)",
        }}
      />
      <header
        className="sticky z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/85 backdrop-blur-md"
        style={{
          top: "env(safe-area-inset-top, 0px)",
          marginTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            aria-label="Track My Biryani home"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            <Image
              src="/logo_medium.jpeg"
              alt=""
              width={36}
              height={36}
              className="rounded-xl"
              priority
            />
            <span className="hidden text-sm font-semibold tracking-tight sm:inline sm:text-base">
              Track My Biryani
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            <a
              href="#features"
              className="text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-text)]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-text)]"
            >
              How it works
            </a>
          </nav>

          <Button asChild size="sm">
            <Link href="/?login=1" data-login-trigger className="gap-1.5">
              Get started
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="bg-[var(--color-surface)]">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-2 md:items-center md:gap-10 md:py-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs text-[var(--color-muted)]">
                <Image
                  src="/logo_medium.jpeg"
                  alt=""
                  width={18}
                  height={18}
                  className="rounded-md"
                />
                Everyday expense tracking
              </p>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Where your money goes, in plain sight.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
                Track My Biryani is a simple expense tracker for everyday spending. Log what you
                spent, group it into categories, and see where the month went — without a
                spreadsheet.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/?login=1" className="gap-2">
                    Start tracking
                    <ArrowRight size={16} weight="bold" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#how-it-works">See how it works</a>
                </Button>
              </div>
              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <ImageSquare size={14} aria-hidden="true" />
                  Photo receipts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} aria-hidden="true" />
                  Location tags
                </span>
                <span>Google sign-in or username and password</span>
              </p>
            </div>

            <DashboardPreview />
          </div>
        </section>

        <section id="features" className="border-b border-[var(--color-border)]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
              What you get
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything you need to understand your spending.
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-[var(--color-muted)] sm:text-base">
              Four tools in one place, built around the expenses you actually record.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--color-surface-muted)]">
                    <Icon size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                    {description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="bg-[var(--color-surface)]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
              How it works
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Three steps, then it becomes a habit.
            </h2>

            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
              {steps.map(({ number, icon: Icon, title, description }) => (
                <li key={number}>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-semibold tabular-nums text-[var(--color-muted)]">
                      {number}
                    </span>
                    <Icon size={24} weight="duotone" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between md:py-20">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Start with one expense.
              </h2>
              <p className="mt-3 max-w-xl text-sm opacity-85 sm:text-base">
                The rest of the picture builds itself as you go.
              </p>
            </div>
            <Link
              href="/?login=1"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-bg)] px-5 py-3 text-sm font-medium text-[var(--color-text)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-bg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-primary)]"
            >
              Start tracking
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo_medium.jpeg" alt="" width={28} height={28} className="rounded-lg" />
            <div>
              <p className="text-sm font-semibold">Track My Biryani</p>
              <p className="text-xs text-[var(--color-muted)]">Everyday expense tracking.</p>
            </div>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--color-muted)]"
          >
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <p className="text-xs text-[var(--color-muted)]">© 2026 Track My Biryani</p>
        </div>
      </footer>

      <LoginOverlay open={login === "1"} nextPath={next} oauthError={oauthError} />
    </>
  );
}
