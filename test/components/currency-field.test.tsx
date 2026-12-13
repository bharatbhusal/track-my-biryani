import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CurrencyNotice, CurrencySelector } from "@/components/forms/currency-field";

const rates = { USD: 1, INR: 80, NPR: 128 };

describe("CurrencyNotice", () => {
  it("names the posting currency and links to settings", () => {
    const html = renderToStaticMarkup(<CurrencyNotice currency="INR" />);

    expect(html).toContain("Indian Rupee (INR)");
    expect(html).toContain('href="/profile"');
  });
});

describe("CurrencySelector", () => {
  it("shows the converted hint when the currency differs from the preference", () => {
    const html = renderToStaticMarkup(
      <CurrencySelector
        value="INR"
        onChange={() => {}}
        preferred="NPR"
        amount={100}
        rates={rates}
      />,
    );

    expect(html).toContain("≈");
    expect(html).toContain("NPR");
    expect(html).toContain("160");
  });

  it("hides the hint when the currency matches the preference", () => {
    const html = renderToStaticMarkup(
      <CurrencySelector
        value="NPR"
        onChange={() => {}}
        preferred="NPR"
        amount={100}
        rates={rates}
      />,
    );

    expect(html).not.toContain("≈");
  });
});
