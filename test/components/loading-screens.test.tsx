import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

const screens: Array<[string, string, () => Promise<{ default: () => React.ReactNode }>]> = [
  ["dashboard", "Loading dashboard…", () => import("@/app/(main)/dashboard/loading")],
  ["expenses form", "Loading expense form…", () => import("@/app/(main)/expenses/loading")],
  [
    "expense detail",
    "Loading expense details…",
    () => import("@/app/(main)/expenses/[id]/loading"),
  ],
  [
    "expense edit",
    "Loading expense form…",
    () => import("@/app/(main)/expenses/[id]/edit/loading"),
  ],
  ["categories", "Loading categories…", () => import("@/app/(main)/categories/loading")],
  [
    "category detail",
    "Loading category details…",
    () => import("@/app/(main)/categories/[id]/loading"),
  ],
  ["buckets", "Loading buckets…", () => import("@/app/(main)/buckets/loading")],
  ["bucket detail", "Loading bucket details…", () => import("@/app/(main)/buckets/[id]/loading")],
  [
    "bucket invite",
    "Loading bucket invitation…",
    () => import("@/app/(main)/buckets/[id]/invite/loading"),
  ],
  ["budgets", "Loading budgets…", () => import("@/app/(main)/budgets/loading")],
  ["logs", "Loading activity logs…", () => import("@/app/(main)/logs/loading")],
  ["more", "Loading settings…", () => import("@/app/(main)/more/loading")],
  ["profile", "Loading profile…", () => import("@/app/(main)/profile/loading")],
];

describe("route loading screens", () => {
  it.each(screens)("renders %s as a labelled status region", async (_name, label, load) => {
    const { default: Loading } = await load();
    const html = renderToStaticMarkup(<Loading />);
    expect(html).toContain('role="status"');
    expect(html).toContain("sr-only");
    expect(html).toContain(label);
    expect(html).toContain("skeleton-shimmer");
  });

  it("uses the expense-form loader for the edit route, not the detail loader", async () => {
    const { default: EditLoading } = await import("@/app/(main)/expenses/[id]/edit/loading");
    const html = renderToStaticMarkup(<EditLoading />);
    expect(html).toContain("Loading expense form…");
    expect(html).not.toContain("Loading expense details…");
    expect(html).toContain("h-30 w-full");
  });
});
