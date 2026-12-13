import { describe, expect, it } from "vitest";

import { isSupportedCurrency } from "@/constants/currencies";
import { buildAmountConversionStage, convertAmount, normalizeCurrency } from "@/lib/currency";

const rates = { USD: 1, INR: 80, NPR: 128, EUR: 0.9 };

describe("convertAmount", () => {
  it("converts INR to NPR", () => {
    expect(convertAmount(100, "INR", "NPR", rates)).toBe(160);
  });

  it("is identity for the same currency", () => {
    expect(convertAmount(100, "INR", "INR", rates)).toBe(100);
  });

  it("leaves unknown currencies unchanged", () => {
    expect(convertAmount(100, "XXX", "NPR", rates)).toBe(100);
  });

  it("keeps zero at zero", () => {
    expect(convertAmount(0, "INR", "NPR", rates)).toBe(0);
  });

  it("rounds to two decimals", () => {
    expect(convertAmount(10, "USD", "INR", rates)).toBe(800);
    expect(convertAmount(1, "EUR", "INR", rates)).toBe(88.89);
  });

  it("leaves an unsupported legacy currency unchanged even when a rate exists", () => {
    expect(convertAmount(100, "GBP", "NPR", { ...rates, GBP: 0.8 })).toBe(100);
  });
});

describe("normalizeCurrency", () => {
  it("keeps a supported code", () => {
    expect(normalizeCurrency("INR", "NPR")).toBe("INR");
  });

  it("falls back for an unsupported or missing code", () => {
    expect(normalizeCurrency("GBP", "NPR")).toBe("NPR");
    expect(normalizeCurrency(undefined, "NPR")).toBe("NPR");
  });
});

describe("isSupportedCurrency", () => {
  it("accepts NPR", () => {
    expect(isSupportedCurrency("NPR")).toBe(true);
  });

  it("rejects GBP", () => {
    expect(isSupportedCurrency("GBP")).toBe(false);
  });
});

describe("buildAmountConversionStage", () => {
  it("emits an $addFields stage with a $switch defaulting to 1", () => {
    const stage = buildAmountConversionStage("NPR", rates);
    const expression = (stage.$addFields as Record<string, unknown>)._amount as {
      $multiply: [string, { $switch: { default: number } }];
    };

    expect(expression.$multiply[0]).toBe("$amount");
    expect(expression.$multiply[1].$switch.default).toBe(1);
  });

  it("uses a custom amount and output field", () => {
    const stage = buildAmountConversionStage("NPR", rates, {
      amountField: "$price",
      outputField: "converted",
    });
    const expression = (stage.$addFields as Record<string, unknown>).converted as {
      $multiply: [string, unknown];
    };

    expect(expression.$multiply[0]).toBe("$price");
  });
});
