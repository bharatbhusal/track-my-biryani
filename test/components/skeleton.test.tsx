import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SkeletonGroup } from "@/components/skeletons/skeleton-group";
import { Skeleton } from "@/components/ui/skeleton";

describe("Skeleton", () => {
  it("is hidden from assistive tech and uses the shimmer class", () => {
    const html = renderToStaticMarkup(<Skeleton className="h-4 w-10" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("skeleton-shimmer");
    expect(html).not.toContain("animate-pulse");
  });
});

describe("SkeletonGroup", () => {
  it("announces a labelled busy status region", () => {
    const html = renderToStaticMarkup(<SkeletonGroup label="Loading expenses">x</SkeletonGroup>);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Loading expenses");
    expect(html).toContain("sr-only");
  });

  it("can render a non-busy region", () => {
    const html = renderToStaticMarkup(
      <SkeletonGroup label="Refreshing" busy={false}>
        x
      </SkeletonGroup>,
    );
    expect(html).toContain('aria-busy="false"');
  });
});
