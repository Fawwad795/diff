import { Spinner } from "@heroui/react";

import { CheckCircleIcon } from "@/components/icons";

/** What a view shows while it reads its files: a small spinner and a line. */
export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <p
      aria-live="polite"
      className="flex items-center gap-2 text-sm text-muted"
    >
      <Spinner size="sm" />
      {children}
    </p>
  );
}

/** The calm line a view shows when the two files turn out to be the same. */
export function NoChanges() {
  return (
    <p
      className="flex items-center gap-2 rounded-2xl bg-surface-secondary px-4 py-2 text-sm"
      role="status"
    >
      <CheckCircleIcon className="shrink-0 text-muted" />
      No changes found between the two versions.
    </p>
  );
}
