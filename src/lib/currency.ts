import type { PipelineStage } from "mongoose";

import {
  isSupportedCurrency,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
} from "@/constants/currencies";

export type ConversionContext = {
  preferred: CurrencyCode;
  rates: Record<string, number>;
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Converts between currencies using `rates`, where `rates[X]` is the number of
 * units of X per 1 USD. Unknown codes are returned unchanged so a bad record
 * can never poison an aggregation with NaN.
 */
export function convertAmount(
  amount: number,
  from: string,
  to: string,
  rates: Record<string, number>,
): number {
  if (from === to || !isSupportedCurrency(from) || !isSupportedCurrency(to)) return amount;

  const fromRate = rates[from];
  const toRate = rates[to];
  if (!fromRate || !toRate) return amount;

  return round2((amount * toRate) / fromRate);
}

/** Maps a stored (possibly legacy) code onto the supported catalog. */
export function normalizeCurrency(value: string | undefined, fallback: CurrencyCode): CurrencyCode {
  return value && isSupportedCurrency(value) ? value : fallback;
}

/**
 * Builds an `$addFields` stage that converts each document's amount from its
 * own `currency` field into the preferred currency. Documents with an unknown
 * or missing currency keep their raw amount (factor 1).
 */
export function buildAmountConversionStage(
  preferred: CurrencyCode,
  rates: Record<string, number>,
  {
    amountField = "$amount",
    outputField = "_amount",
  }: {
    amountField?: string;
    outputField?: string;
  } = {},
): PipelineStage.AddFields {
  const preferredRate = rates[preferred] ?? 1;

  const branches = SUPPORTED_CURRENCIES.map((currency) => {
    const currencyRate = rates[currency];
    return {
      case: { $eq: ["$currency", currency] },
      then: currencyRate ? preferredRate / currencyRate : 1,
    };
  });

  return {
    $addFields: {
      [outputField]: {
        $multiply: [amountField, { $switch: { branches, default: 1 } }],
      },
    },
  };
}
