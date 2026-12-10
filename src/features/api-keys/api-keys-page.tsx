"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/modals/dialog";
import { ApiKeyCard } from "@/features/api-keys/api-key-card";
import { CreateApiKeyDialog } from "@/features/api-keys/create-api-key-dialog";
import { NewApiKeyDialog } from "@/features/api-keys/new-api-key-dialog";
import {
  MAX_ACTIVE_API_KEYS,
  type ApiKeySummary,
  type CreateApiKeyResult,
} from "@/constants/types/api-key.types";
import {
  useCreateApiKeyMutation,
  useListApiKeysQuery,
  useRevokeApiKeyMutation,
} from "@/lib/api/api-keys";

export function ApiKeysPage() {
  const { data: keys = [], isLoading, isError } = useListApiKeysQuery();
  const [createApiKey, { isLoading: creating }] = useCreateApiKeyMutation();
  const [revokeApiKey, { isLoading: revoking }] = useRevokeApiKeyMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [pendingName, setPendingName] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateApiKeyResult | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeySummary | null>(null);

  const active = keys.filter((key) => !key.revokedAt);
  const revoked = keys.filter((key) => key.revokedAt);
  const atLimit = active.length >= MAX_ACTIVE_API_KEYS;

  const onCreate = async () => {
    if (!pendingName) return;
    try {
      const result = await createApiKey({ name: pendingName }).unwrap();
      setPendingName(null);
      setCreated(result);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create API key");
    }
  };

  const onRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeApiKey(revokeTarget.id).unwrap();
      setRevokeTarget(null);
      toast.success("API key revoked");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revoke API key");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">API keys</h2>
          <p className="text-xs text-[var(--color-muted)]">
            For external tools like Scriptable, CLI, or your own scripts.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={atLimit}
          title={atLimit ? `Revoke a key first (max ${MAX_ACTIVE_API_KEYS})` : undefined}
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
          Generate
        </Button>
      </div>

      {atLimit ? (
        <p className="text-xs text-[var(--color-muted)]">
          You have {MAX_ACTIVE_API_KEYS} active keys. Revoke one to create another.
        </p>
      ) : null}

      {isLoading ? (
        <Card>
          <p className="text-sm text-[var(--color-muted)]">Loading keys…</p>
        </Card>
      ) : isError ? (
        <Card>
          <p className="text-sm text-[var(--color-danger)]">Could not load API keys.</p>
        </Card>
      ) : (
        <>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              Active
            </h3>
            {active.length ? (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
                {active.map((key) => (
                  <ApiKeyCard key={key.id} apiKey={key} onRevoke={setRevokeTarget} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No active keys"
                description="Generate a key and paste it into your external tool."
              />
            )}
          </section>

          {revoked.length ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                Revoked
              </h3>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
                {revoked.map((key) => (
                  <ApiKeyCard key={key.id} apiKey={key} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      <CreateApiKeyDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onNext={(name) => {
          setCreateOpen(false);
          setPendingName(name);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingName)}
        title="Create API key"
        subtitle={pendingName ?? ""}
        description="This key cannot be edited or deleted later. It can only be revoked. Continue?"
        onCancel={() => setPendingName(null)}
        onConfirm={onCreate}
        confirmDisabled={creating}
        confirmLabel="Create key"
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke API key"
        subtitle={revokeTarget?.name ?? ""}
        description="Anything using this key stops working immediately. This cannot be undone."
        onCancel={() => setRevokeTarget(null)}
        onConfirm={onRevoke}
        confirmDisabled={revoking}
        confirmLabel="Revoke key"
      />

      <NewApiKeyDialog result={created} onClose={() => setCreated(null)} />

      {creating || revoking ? (
        <p className="text-center text-xs text-[var(--color-muted)]">
          {creating ? "Creating key…" : "Revoking key…"}
        </p>
      ) : null}
    </div>
  );
}
