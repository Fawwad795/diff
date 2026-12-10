// Turns the ops of a text diff into the rows the text view draws. Kept apart
// from the component so it can be tested without React.

import type { Op } from "@diff/engine";
import type { TextUnit } from "@/adapters/text";

export type RowKind = "equal" | "added" | "removed";

/** One drawn line of the text view. */
export interface TextRow {
  /** Position in the full list of rows. Stable, so it serves as a React key. */
  id: number;
  kind: RowKind;
  text: string;
  /** Line number in the old file. Missing on an added row. */
  oldLine?: number;
  /** Line number in the new file. Missing on a removed row. */
  newLine?: number;
  /**
   * True on the first row of each block of changes. A block is a run of
   * removed and added rows with no unchanged row between them, so a changed
   * line, red above green, is one block. This row carries `data-change`.
   */
  startsRun: boolean;
}

/** One row per op, in document order. Unchanged rows show the new file's text. */
export function buildRows(
  oldUnits: TextUnit[],
  newUnits: TextUnit[],
  ops: readonly Op[],
): TextRow[] {
  let inRun = false;

  return ops.map((op, id) => {
    if (op.kind === "equal") {
      inRun = false;

      return {
        id,
        kind: "equal",
        text: newUnits[op.b].text,
        oldLine: oldUnits[op.a].anchor.line,
        newLine: newUnits[op.b].anchor.line,
        startsRun: false,
      };
    }

    const startsRun = !inRun;

    inRun = true;

    if (op.kind === "delete") {
      const unit = oldUnits[op.a];

      return {
        id,
        kind: "removed",
        text: unit.text,
        oldLine: unit.anchor.line,
        startsRun,
      };
    }

    const unit = newUnits[op.b];

    return {
      id,
      kind: "added",
      text: unit.text,
      newLine: unit.anchor.line,
      startsRun,
    };
  });
}

/** Rows that are shown, or a run of unchanged rows folded behind a button. */
export type Segment =
  { type: "rows"; rows: TextRow[] } | { type: "hidden"; rows: TextRow[] };

/** A run of unchanged lines longer than this is folded. */
export const FOLD_ABOVE = 8;
/** Unchanged lines kept next to each change when a run is folded. */
export const CONTEXT = 3;

/**
 * Folds every run of more than FOLD_ABOVE unchanged rows, keeping CONTEXT
 * rows next to each change. Nothing is folded when the files match, so the
 * whole document stays readable.
 */
export function collapseRows(rows: TextRow[]): Segment[] {
  const segments: Segment[] = [];
  const show = (shown: TextRow[]) => {
    if (shown.length === 0) return;
    const last = segments[segments.length - 1];

    if (last?.type === "rows") last.rows.push(...shown);
    else segments.push({ type: "rows", rows: [...shown] });
  };

  if (rows.every((row) => row.kind === "equal")) {
    show(rows);

    return segments;
  }

  let i = 0;

  while (i < rows.length) {
    if (rows[i].kind !== "equal") {
      show([rows[i]]);
      i++;
      continue;
    }

    let end = i;

    while (end < rows.length && rows[end].kind === "equal") end++;

    if (end - i <= FOLD_ABOVE) {
      show(rows.slice(i, end));
    } else {
      // Keep context only on the sides that touch a change.
      const from = i === 0 ? i : i + CONTEXT;
      const to = end === rows.length ? end : end - CONTEXT;

      show(rows.slice(i, from));
      segments.push({ type: "hidden", rows: rows.slice(from, to) });
      show(rows.slice(to, end));
    }
    i = end;
  }

  return segments;
}
