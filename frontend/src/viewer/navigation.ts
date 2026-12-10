// Pure helpers behind ChangeNav, kept apart so they can be tested without React.

import type { Op } from "@diff/engine";

/** What a view reports once it has diffed its two files. */
export interface DiffResult {
  ops: ReadonlyArray<Pick<Op, "kind">>;
  elapsedMs: number;
}

export interface ChangeCounts {
  added: number;
  removed: number;
}

export function countChanges(ops: DiffResult["ops"]): ChangeCounts {
  let added = 0;
  let removed = 0;

  for (const op of ops) {
    if (op.kind === "insert") added++;
    else if (op.kind === "delete") removed++;
  }

  return { added, removed };
}

/** The change after `current`, going back to the first after the last. -1 means none yet. */
export function nextIndex(current: number, total: number): number {
  if (total === 0) return -1;

  return (current + 1) % total;
}

/** The change before `current`, going to the last before the first. */
export function previousIndex(current: number, total: number): number {
  if (total === 0) return -1;
  if (current <= 0) return total - 1;

  return current - 1;
}

/** True when a key press is meant for a text field and not for navigation. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || !(target as Element).tagName) return false;
  const el = target as HTMLElement;
  const tag = el.tagName;

  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable === true ||
    el.getAttribute("contenteditable") === "true"
  );
}

/** Every marked change under `root`, in document order. */
export function findChanges(root: ParentNode): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      '[data-change="added"], [data-change="removed"]',
    ),
  );
}
