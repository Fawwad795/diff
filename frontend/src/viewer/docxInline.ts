// Shades a drawn Word document with the result of a diff, in place.
// Inserted units get `diff-added`. Each deleted unit is copied from the hidden
// old document, gets `diff-removed`, and is put back just before the new unit
// that follows it, so a removed table row returns to the same table.

import type { Op } from "@diff/engine";
import type { DocxUnit } from "@/adapters/docx";

/** The ops this module reads: the engine's own. */
export type DocxOp = Op;

export type ChangeKind = "added" | "removed";

/** One shaded element, in document order, for the gutter to place a sign beside. */
export interface Mark {
  el: HTMLElement;
  kind: ChangeKind;
}

export const ADDED_CLASS = "diff-added";
export const REMOVED_CLASS = "diff-removed";

function isRow(el: HTMLElement): el is HTMLTableRowElement {
  return el.tagName === "TR";
}

/** The units of `units` whose element is a row of `table`. */
function rowsOf(units: DocxUnit[], table: Element): number[] {
  const out: number[] = [];

  units.forEach((u, i) => {
    if (isRow(u.anchor.el) && u.anchor.el.closest("table") === table) {
      out.push(i);
    }
  });

  return out;
}

function shade(el: HTMLElement, kind: ChangeKind): HTMLElement {
  el.classList.add(kind === "added" ? ADDED_CLASS : REMOVED_CLASS);

  return el;
}

/** A copy of an old element without the ids docx-preview set, so no id is on the page twice. */
function copyWithoutIds<T extends HTMLElement>(el: T): T {
  const copy = el.cloneNode(true) as T;

  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));

  return copy;
}

/** A copy of an old element, shaded red. */
function removedCopy(el: HTMLElement): HTMLElement {
  return shade(copyWithoutIds(el), "removed");
}

/** A copy of `table` without its rows, for loose removed rows to go into. */
function emptyTableLike(table: HTMLTableElement): HTMLTableElement {
  const shell = table.cloneNode(false) as HTMLTableElement;
  const colgroup = table.querySelector(":scope > colgroup");

  if (colgroup) shell.appendChild(colgroup.cloneNode(true));
  shell.appendChild(document.createElement("tbody"));

  return shell;
}

/**
 * Counts the merged cells of `table` again after rows were put into it.
 * docx-preview draws a vertical merge as one cell with a `rowSpan` and a
 * hidden cell in each row below it. A copied row changes how many rows the
 * merge covers, so each span is rebuilt from the hidden cells under it.
 */
function respan(table: HTMLTableElement) {
  const open = new Map<number, HTMLTableCellElement>();

  for (const row of Array.from(table.rows)) {
    if (row.closest("table") !== table) continue;
    let col = 0;

    for (const cell of Array.from(row.cells)) {
      const above = open.get(col);

      if (cell.style.display === "none" && above) {
        above.rowSpan += 1;
      } else {
        // A hidden cell with nothing above it to join is shown again.
        cell.style.display = "";
        cell.rowSpan = 1;
        open.set(col, cell);
      }
      col += cell.colSpan;
    }
  }
}

/** Puts `node` just before `next`, or after `prev`, or at the end of `root`. */
function place(
  node: HTMLElement,
  next: HTMLElement | null,
  prev: HTMLElement | null,
  root: HTMLElement,
) {
  const nodeIsRow = isRow(node);

  if (next && nodeIsRow === isRow(next)) {
    next.before(node);
  } else if (next && !nodeIsRow) {
    // A paragraph or table goes before the table the next row sits in.
    (next.closest("table") ?? next).before(node);
  } else if (prev && nodeIsRow === isRow(prev)) {
    prev.after(node);
  } else if (prev) {
    (prev.closest("table") ?? prev).after(node);
  } else if (next) {
    next.before(node);
  } else {
    (root.querySelector("article") ?? root).appendChild(node);
  }
}

/**
 * Applies `ops` to the drawn new document. `oldUnits` come from the hidden old
 * document, `newUnits` from the visible one. Returns the shaded elements in
 * document order and sets `data-change` on the first element of each run. A
 * run is a block of changes with no unchanged unit inside it, so a red row
 * and the green row below it are one stop for next/previous.
 */
export function applyDocxOps(
  root: HTMLElement,
  oldUnits: DocxUnit[],
  newUnits: DocxUnit[],
  ops: DocxOp[],
): Mark[] {
  const deleted = new Set<number>();

  for (const op of ops) if (op.kind === "delete") deleted.add(op.a);

  // Where each deletion goes: before an insertion of its block of changes
  // (so red sits above green whatever order the ops come in), or before the
  // next unchanged unit. `blockOf` numbers the blocks.
  const blockOf: number[] = new Array(ops.length).fill(-1);
  let blocks = 0;
  const nextB: (number | null)[] = new Array(ops.length).fill(null);
  let upcoming: number | null = null;

  for (let i = ops.length - 1; i >= 0; i--) {
    const op = ops[i];

    if (op.kind === "equal") upcoming = op.b;
    else nextB[i] = upcoming;
  }
  for (let i = 0; i < ops.length;) {
    if (ops[i].kind === "equal") {
      i++;
      continue;
    }
    let end = i;

    while (end < ops.length && ops[end].kind !== "equal") end++;
    // With as many deletions as insertions, pair the k-th deletion with the
    // k-th insertion, so each changed row shows as red directly above its
    // green replacement. With different counts nothing says which row
    // replaced which, so every deletion goes above the first insertion.
    const inserts: number[] = [];
    let deletes = 0;

    for (let k = i; k < end; k++) {
      const op = ops[k];

      blockOf[k] = blocks;
      if (op.kind === "insert") inserts.push(op.b);
      else deletes++;
    }
    const paired = deletes === inserts.length;
    let nth = 0;

    for (let k = i; k < end; k++) {
      if (ops[k].kind !== "delete") continue;
      if (inserts.length > 0) nextB[k] = inserts[paired ? nth : 0];
      nth++;
    }
    blocks++;
    i = end;
  }

  // The new unit before each block of changes, so deletions can follow it.
  const prevBOf: (number | null)[] = new Array(ops.length).fill(null);
  let lastEqual: number | null = null;

  ops.forEach((op, k) => {
    if (op.kind === "equal") lastEqual = op.b;
    else prevBOf[k] = lastEqual;
  });

  const marks: Mark[] = [];
  const blockOfMark = new Map<HTMLElement, number>();
  const mark = (el: HTMLElement, kind: ChangeKind, i: number) => {
    marks.push({ el, kind });
    blockOfMark.set(el, blockOf[i]);
  };
  const copiedTables = new Set<Element>();
  // Whole tables copied back keep the merged cells they had.
  const copiedWhole = new Set<HTMLTableElement>();
  let looseTable: { old: Element; copy: HTMLTableElement } | null = null;
  // The last copy put back in the current block. With nothing after the
  // block to go before, the next copy follows this one, to keep their order.
  let lastPlaced: HTMLElement | null = null;

  ops.forEach((op, i) => {
    if (op.kind === "equal") {
      looseTable = null;
      lastPlaced = null;

      return;
    }
    if (op.kind === "insert") {
      mark(shade(newUnits[op.b].anchor.el, "added"), "added", i);
      looseTable = null;

      return;
    }

    const oldEl = oldUnits[op.a].anchor.el;
    const next = nextB[i] === null ? null : newUnits[nextB[i]!].anchor.el;
    const prevB = prevBOf[i];
    const prev =
      next === null && lastPlaced
        ? lastPlaced
        : prevB === null
          ? null
          : newUnits[prevB].anchor.el;

    if (!isRow(oldEl)) {
      const copy = removedCopy(oldEl);

      place(copy, next, prev, root);
      mark(copy, "removed", i);
      looseTable = null;
      lastPlaced = copy;

      return;
    }

    const oldTable = oldEl.closest("table")!;

    // A whole removed table goes back as one table.
    if (rowsOf(oldUnits, oldTable).every((a) => deleted.has(a))) {
      if (copiedTables.has(oldTable)) return;
      copiedTables.add(oldTable);
      const copy = copyWithoutIds(oldTable as HTMLTableElement);

      place(copy, next, prev, root);
      copiedWhole.add(copy);
      for (const row of Array.from(copy.rows)) {
        if (row.closest("table") !== copy) continue;
        mark(shade(row, "removed"), "removed", i);
      }
      looseTable = null;
      lastPlaced = copy;

      return;
    }

    const copy = removedCopy(oldEl);
    const nextIsRow = next !== null && isRow(next);
    const prevIsRow = prev !== null && isRow(prev);

    if (nextIsRow || prevIsRow) {
      place(copy, next, prev, root);
      lastPlaced = copy;
    } else {
      // No new row next to it: keep loose rows of one old table together.
      if (!looseTable || looseTable.old !== oldTable) {
        const shell = emptyTableLike(oldTable as HTMLTableElement);

        place(shell, next, prev, root);
        looseTable = { old: oldTable, copy: shell };
      }
      looseTable.copy.tBodies[0].appendChild(copy);
      lastPlaced = looseTable.copy;
    }
    mark(copy, "removed", i);
  });

  // Rows went into these tables, so their merged cells cover more rows now.
  const touched = new Set<HTMLTableElement>();

  for (const { el, kind } of marks) {
    const table = kind === "removed" && isRow(el) ? el.closest("table") : null;

    if (table && !copiedWhole.has(table)) touched.add(table);
  }
  touched.forEach(respan);

  // Order the marks as they now sit on the page.
  marks.sort((x, y) =>
    x.el === y.el
      ? 0
      : x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
  );

  let lastBlock = -1;

  for (const { el, kind } of marks) {
    const block = blockOfMark.get(el)!;

    el.dataset.edit = kind;
    if (block !== lastBlock) el.dataset.change = kind;
    lastBlock = block;
  }

  return marks;
}
