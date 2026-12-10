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

/** A copy of an old element, shaded red, with the ids docx-preview set removed. */
function removedCopy(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement;

  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));

  return shade(copy, "removed");
}

/** A copy of `table` without its rows, for loose removed rows to go into. */
function emptyTableLike(table: HTMLTableElement): HTMLTableElement {
  const shell = table.cloneNode(false) as HTMLTableElement;
  const colgroup = table.querySelector(":scope > colgroup");

  if (colgroup) shell.appendChild(colgroup.cloneNode(true));
  shell.appendChild(document.createElement("tbody"));

  return shell;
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
 * document order and sets `data-change` on the first element of each run.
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
  // next unchanged unit.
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
    // Pair the k-th deletion with the k-th insertion, so each changed row
    // shows as red directly above its green replacement. Extra deletions
    // go after the last insertion.
    const inserts: number[] = [];

    for (let k = i; k < end; k++) {
      const op = ops[k];

      if (op.kind === "insert") inserts.push(op.b);
    }
    let nth = 0;

    for (let k = i; k < end; k++) {
      if (ops[k].kind !== "delete") continue;
      if (nth < inserts.length) nextB[k] = inserts[nth];
      nth++;
    }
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
  const copiedTables = new Set<Element>();
  let looseTable: { old: Element; copy: HTMLTableElement } | null = null;

  ops.forEach((op, i) => {
    if (op.kind === "equal") {
      looseTable = null;

      return;
    }
    if (op.kind === "insert") {
      const el = shade(newUnits[op.b].anchor.el, "added");

      marks.push({ el, kind: "added" });
      looseTable = null;

      return;
    }

    const oldEl = oldUnits[op.a].anchor.el;
    const next = nextB[i] === null ? null : newUnits[nextB[i]!].anchor.el;
    const prevB = prevBOf[i];
    const prev = prevB === null ? null : newUnits[prevB].anchor.el;

    if (!isRow(oldEl)) {
      const copy = removedCopy(oldEl);

      place(copy, next, prev, root);
      marks.push({ el: copy, kind: "removed" });
      looseTable = null;

      return;
    }

    const oldTable = oldEl.closest("table")!;

    // A whole removed table goes back as one table.
    if (rowsOf(oldUnits, oldTable).every((a) => deleted.has(a))) {
      if (copiedTables.has(oldTable)) return;
      copiedTables.add(oldTable);
      const copy = oldTable.cloneNode(true) as HTMLTableElement;

      copy.removeAttribute("id");
      place(copy, next, prev, root);
      for (const row of Array.from(copy.rows)) {
        if (row.closest("table") !== copy) continue;
        marks.push({ el: shade(row, "removed"), kind: "removed" });
      }

      return;
    }

    const copy = removedCopy(oldEl);
    const nextIsRow = next !== null && isRow(next);
    const prevIsRow = prev !== null && isRow(prev);

    if (nextIsRow || prevIsRow) {
      place(copy, next, prev, root);
    } else {
      // No new row next to it: keep loose rows of one old table together.
      if (!looseTable || looseTable.old !== oldTable) {
        const shell = emptyTableLike(oldTable as HTMLTableElement);

        place(shell, next, prev, root);
        looseTable = { old: oldTable, copy: shell };
      }
      looseTable.copy.tBodies[0].appendChild(copy);
    }
    marks.push({ el: copy, kind: "removed" });
  });

  // Order the marks as they now sit on the page.
  marks.sort((x, y) =>
    x.el === y.el
      ? 0
      : x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
  );

  let last: Mark | null = null;

  for (const mark of marks) {
    const continues =
      last !== null && last.kind === mark.kind && adjacent(last.el, mark.el);

    if (!continues) mark.el.dataset.change = mark.kind;
    last = mark;
  }

  return marks;
}

/** True when `b` directly follows `a`, so both belong to one run. */
function adjacent(a: HTMLElement, b: HTMLElement): boolean {
  return a.nextElementSibling === b;
}
