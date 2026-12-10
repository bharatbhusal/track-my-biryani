"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/modals/dialog";

export function CreateApiKeyDialog({
  open,
  onClose,
  onNext,
}: {
  open: boolean;
  onClose: () => void;
  onNext: (name: string) => void;
}) {
  const [name, setName] = useState("");

  const close = () => {
    setName("");
    onClose();
  };

  const trimmed = name.trim();

  return (
    <Modal
      open={open}
      title="Generate API key"
      subtitle="Name this key so you can recognize it later"
      onClose={close}
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          onNext(trimmed);
          setName("");
        }}
      >
        <Input
          autoFocus
          value={name}
          maxLength={60}
          placeholder="iPhone widgets"
          onChange={(event) => setName(event.target.value)}
        />
        <p className="text-xs text-[var(--color-muted)]">
          A key can do everything your account can. It never expires, but you can revoke it at any
          time.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!trimmed}>
            Continue
          </Button>
        </div>
      </form>
    </Modal>
  );
}
