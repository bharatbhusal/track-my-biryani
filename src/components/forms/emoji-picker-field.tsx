"use client";

import { Input } from "@/components/ui/input";

type EmojiPickerFieldProps = {
  value: string;
  onChange: (emoji: string) => void;
  label?: string;
};

export function EmojiPickerField({ value, onChange, label }: EmojiPickerFieldProps) {
  return (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium text-[var(--color-text)]">{label}</label>}
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="w-12"
      />
    </div>
  );
}
