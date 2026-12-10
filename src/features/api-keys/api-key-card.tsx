"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { ApiKeySummary } from "@/constants/types/api-key.types";
import { cn } from "@/lib/utils";

function formatDate(value?: string): string {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ApiKeyCard({
  apiKey,
  onRevoke,
}: {
  apiKey: ApiKeySummary;
  onRevoke?: (apiKey: ApiKeySummary) => void;
}) {
  const revoked = Boolean(apiKey.revokedAt);

  return (
    <Card className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{apiKey.name}</p>
          <p className="truncate font-mono text-xs text-[var(--color-muted)]">{apiKey.prefix}…</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            revoked
              ? "border-[var(--color-border)] text-[var(--color-muted)]"
              : "border-[var(--color-primary)] text-[var(--color-primary)]",
          )}
        >
          {revoked ? "Revoked" : "Active"}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-[var(--color-muted)]">Created</dt>
          <dd>{formatDate(apiKey.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-[var(--color-muted)]">Last used</dt>
          <dd>{formatDate(apiKey.lastUsedAt)}</dd>
        </div>
        {apiKey.revokedAt ? (
          <div>
            <dt className="text-[var(--color-muted)]">Revoked</dt>
            <dd>{formatDate(apiKey.revokedAt)}</dd>
          </div>
        ) : null}
      </dl>

      {!revoked && onRevoke ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="w-full"
          onClick={() => onRevoke(apiKey)}
        >
          Revoke
        </Button>
      ) : null}
    </Card>
  );
}
