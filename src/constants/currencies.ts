export const SUPPORTED_CURRENCIES = ["INR", "NPR", "USD", "EUR"] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export type CurrencyMeta = {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
};

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: "INR", name: "Indian Rupee", symbol: "₹", locale: "en-IN" },
  NPR: { code: "NPR", name: "Nepali Rupee", symbol: "रू", locale: "en-NP" },
  USD: { code: "USD", name: "US Dollar", symbol: "$", locale: "en-US" },
  EUR: { code: "EUR", name: "Euro", symbol: "€", locale: "de-DE" },
};

export const DEFAULT_CURRENCY: CurrencyCode = "INR";

export function isSupportedCurrency(value: string): value is CurrencyCode {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}
