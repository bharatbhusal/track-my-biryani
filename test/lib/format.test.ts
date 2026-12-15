import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/lib/format";

describe("formatCurrency", () => {
  it("renders each supported currency with its symbol", () => {
    expect(formatCurrency(160, "INR")).toContain("₹");
    expect(formatCurrency(160, "NPR")).toContain("रू");
    expect(formatCurrency(160, "NPR")).not.toContain("NPR");
    expect(formatCurrency(160, "USD")).toContain("$");
    expect(formatCurrency(160, "EUR")).toContain("€");
  });

  it("uses the currency's locale (lakh grouping for INR)", () => {
    expect(formatCurrency(160000, "INR")).toContain("L");
  });

  it("falls back safely for a malformed currency", () => {
    expect(() => formatCurrency(160, "not-a-code")).not.toThrow();
  });
});
