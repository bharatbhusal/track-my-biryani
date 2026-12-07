"use client";

import { StatCard } from "@/components/stat-card";
import { StatRowSkeleton } from "@/components/skeletons";
import { formatCurrency } from "@/lib/format";
import { useAppSelector } from "@/store/hooks";
import type { DashboardCard } from "@/constants/types/analytics.types";

type ExpenseOverviewProps = {
  data: DashboardCard[] | null;
  isLoading: boolean;
};

const currencyKeys = new Set([
  "total_spend",
  "spend_per_day",
  "spend_per_month",
  "avg_amount",
  "min_amount",
  "max_amount",
]);

export function ExpenseOverview({ data, isLoading }: ExpenseOverviewProps) {
  const currency = useAppSelector((s) => s.preferences.currency);

  return (
    <div>
      {isLoading || !data ? (
        <StatRowSkeleton count={7} />
      ) : (
        <div className="flex flex-wrap gap-2">
          {data.map((card: DashboardCard) => (
            <div key={card.key} className="flex-1">
              <StatCard
                title={card.title}
                value={
                  currencyKeys.has(card.key)
                    ? formatCurrency(card.value, currency)
                    : String(Math.round(card.value))
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
