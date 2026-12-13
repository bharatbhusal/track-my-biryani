import { CURRENCY_META, DEFAULT_CURRENCY } from "@/constants/currencies";
import { formatDateTime } from "@/lib/datetime";

export function formatCurrency(value: number, currency: string = DEFAULT_CURRENCY): string {
  const code = /^[A-Z]{3}$/.test(currency) ? currency : DEFAULT_CURRENCY;
  const meta = CURRENCY_META[code as keyof typeof CURRENCY_META];

  // Intl has no NPR glyph for our locales (it prints "NPR" or "Rs"), so every
  // amount is rendered as the catalog's symbol followed by the localized number.
  const amount = new Intl.NumberFormat(meta?.locale ?? "en-US", {
    notation: "compact",
    compactDisplay: "short",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

  return `${meta?.symbol ?? code}${amount}`;
}

export function formatDate(date: Date | string, locale = "en-IN", timeZone?: string): string {
  return formatDateTime(date, locale, timeZone);
}

export function getChartLabel(preset: string, suffix: string) {
  return preset === "day"
    ? `Hourly ${suffix}`
    : preset === `year`
      ? `Monthly ${suffix}`
      : `Daily ${suffix}`;
}
