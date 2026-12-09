import type { Op } from "./types.ts";

/**
 * Rebuilds the new array from the old array `a` and the ops. Equal steps copy
 * from `a` and insert steps copy from `b`, so the result equals `b` only when
 * the ops are a correct edit script.
 */
export function applyOps(a: string[], b: string[], ops: Op[]): string[] {
  const out: string[] = [];

  for (const op of ops) {
    if (op.kind === "equal") out.push(a[op.a]);
    else if (op.kind === "insert") out.push(b[op.b]);
  }

  return out;
}

/** The number of edits: delete and insert steps. */
export function editCount(ops: Op[]): number {
  let count = 0;

  for (const op of ops) {
    if (op.kind !== "equal") count++;
  }

  return count;
}
