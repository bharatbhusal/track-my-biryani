import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SkeletonGroupProps = {
  label: string;
  children: ReactNode;
  className?: string;
  busy?: boolean;
};

export function SkeletonGroup({ label, children, className, busy = true }: SkeletonGroupProps) {
  return (
    <div role="status" aria-live="polite" aria-busy={busy} className={cn(className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
