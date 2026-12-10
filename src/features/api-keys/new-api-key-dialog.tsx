"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/modals/dialog";
import type { CreateApiKeyResult } from "@/constants/types/api-key.types";

export function NewApiKeyDialog({
  result,
  onClose,
}: {
  result: CreateApiKeyResult | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const key = result?.key ?? "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(true);
      toast.success("API key copied");
    } catch {
      toast.error("Could not copy. Select the key and copy it manually.");
    }
  };

  return (
    <Modal
      open={Boolean(result)}
      title="API key created"
      subtitle="This key is shown only once"
      onClose={() => {
        setCopied(false);
        onClose();
      }}
    >
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-muted)]">
          Copy and store it now. You will not be able to see it again.
        </p>
        <code className="block break-all rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 font-mono text-xs">
          {key}
        </code>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            type="button"
            onClick={() => {
              setCopied(false);
              onClose();
            }}
          >
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
