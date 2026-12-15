"use client";

import Link from "next/link";

import { Select } from "@/components/ui/select";
import { CURRENCY_META, SUPPORTED_CURRENCIES, type CurrencyCode } from "@/constants/currencies";
import { convertAmount } from "@/lib/currency";
import { formatCurrency } from "@/lib/format";

export function CurrencyNotice({ currency }: { currency: CurrencyCode }) {
  const meta = CURRENCY_META[currency];
  return (
    <p className="text-xs text-[var(--color-muted)]">
      Using {meta.name} ({meta.code}).{" "}
      <Link href="/profile" className="underline underline-offset-2">
        Change here
      </Link>
      .
    </p>
  );
}

export function CurrencySelector({
  value,
  onChange,
  preferred,
  amount,
  rates,
}: {
  value: CurrencyCode;
  onChange: (currency: CurrencyCode) => void;
  preferred: CurrencyCode;
  amount?: number;
  rates?: Record<string, number>;
}) {
  const converted =
    rates && amount !== undefined ? convertAmount(amount, value, preferred, rates) : undefined;

  return (
    <div className="space-y-1">
      <Select
        aria-label="Currency"
        value={value}
        onChange={(event) => onChange(event.target.value as CurrencyCode)}
      >
        {SUPPORTED_CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {CURRENCY_META[code].name} ({code})
          </option>
        ))}
      </Select>
      {converted !== undefined && value !== preferred && (
        <p className="text-xs text-[var(--color-muted)]">
          ≈ {formatCurrency(converted, preferred)} in your preferred currency
        </p>
      )}
    </div>
  );
}
