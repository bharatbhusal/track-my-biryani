import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AvatarSkeleton } from "@/components/skeletons/avatar-skeleton";
import { ChartSkeleton } from "@/components/skeletons/chart-skeleton";
import { DetailCardSkeleton, SectionCardSkeleton } from "@/components/skeletons/detail-skeleton";
import { ExpenseFormSkeleton } from "@/components/skeletons/expense-form-skeleton";
import { FilterBarSkeleton } from "@/components/skeletons/filter-bar-skeleton";
import { FormSkeleton } from "@/components/skeletons/form-skeleton";
import { PageHeaderSkeleton } from "@/components/skeletons/page-header-skeleton";
import { CardRowSkeleton, ListRowSkeleton } from "@/components/skeletons/row-card-skeleton";
import { StatRowSkeleton } from "@/components/skeletons/stat-card-skeleton";
import { TableRowsSkeleton } from "@/components/skeletons/table-skeleton";

const shimmerCount = (html: string) => (html.match(/skeleton-shimmer/g) ?? []).length;

describe("content kit", () => {
  it("renders a stat card per requested stat", () => {
    expect(
      shimmerCount(renderToStaticMarkup(<StatRowSkeleton count={3} />)),
    ).toBeGreaterThanOrEqual(6);
  });

  it("hides the header action when asked", () => {
    expect(shimmerCount(renderToStaticMarkup(<PageHeaderSkeleton withAction={false} />))).toBe(1);
    expect(shimmerCount(renderToStaticMarkup(<PageHeaderSkeleton />))).toBe(2);
  });

  it("renders the filter controls", () => {
    expect(shimmerCount(renderToStaticMarkup(<FilterBarSkeleton />))).toBe(3);
  });

  it("renders a round avatar", () => {
    const html = renderToStaticMarkup(<AvatarSkeleton />);
    expect(html).toContain("rounded-full");
    expect(html).toContain("skeleton-shimmer");
  });
});

describe("row and table kit", () => {
  it("renders leading, text and trailing placeholders per card row", () => {
    expect(shimmerCount(renderToStaticMarkup(<CardRowSkeleton />))).toBeGreaterThanOrEqual(4);
  });

  it("renders the requested number of list rows without borders inside a card", () => {
    const html = renderToStaticMarkup(<ListRowSkeleton rows={2} bordered={false} />);
    expect(html.match(/skeleton-shimmer/g)?.length).toBeGreaterThanOrEqual(4);
    expect(html).not.toContain("border-[var(--color-border)]");
  });

  it("renders one table cell per column and row", () => {
    const html = renderToStaticMarkup(<TableRowsSkeleton columns={3} rows={2} />);
    expect(html.match(/<td/g)).toHaveLength(6);
  });
});

describe("chart, form and detail kit", () => {
  it("keeps the chart skeleton visual only", () => {
    const html = renderToStaticMarkup(<ChartSkeleton />);
    expect(html).not.toContain('role="status"');
    expect(shimmerCount(html)).toBe(7);
  });

  it("renders form fields and an optional action", () => {
    expect(
      shimmerCount(renderToStaticMarkup(<FormSkeleton fields={2} withActions={false} />)),
    ).toBe(4);
  });

  it("renders the expense form shape", () => {
    expect(shimmerCount(renderToStaticMarkup(<ExpenseFormSkeleton />))).toBeGreaterThanOrEqual(8);
  });

  it("renders detail fields and section rows", () => {
    expect(
      shimmerCount(renderToStaticMarkup(<DetailCardSkeleton fields={2} />)),
    ).toBeGreaterThanOrEqual(5);
    expect(shimmerCount(renderToStaticMarkup(<SectionCardSkeleton rows={2} />))).toBe(3);
  });
});
