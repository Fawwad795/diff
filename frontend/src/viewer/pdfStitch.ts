// Inline PDF view: where removed lines go back into the new pages.
//
// Pages are images and cannot reflow, so a run of removed lines is cut out of
// the old page as a horizontal band and stitched into the new page just below
// the line that came before it. The page grows taller; nothing else moves.

import type { Op } from "@diff/engine";
import type { PdfAnchor, PdfUnit } from "@/adapters/pdf";

/** A stretch of a drawn page: part of the new page, or a band of an old page. */
export type Segment =
  | { kind: "new"; fromY: number; toY: number }
  | { kind: "old"; page: number; fromY: number; toY: number };

/** A shaded line in a stitched page, measured from its top in page units. */
export interface StitchedBand {
  top: number;
  height: number;
  kind: "added" | "removed";
  first: boolean;
  text?: string;
}

const bottom = (a: PdfAnchor) => a.y + a.height;
/** The middle of the gap between a line and the line below it. */
const between = (above: PdfAnchor, below: PdfAnchor) =>
  (bottom(above) + below.y) / 2;
/** How far past a line a cut goes when it has no neighbour on that side. */
const margin = (a: PdfAnchor) => a.height / 4;

/** A run of removed lines, with where it goes in the new file. */
interface Run {
  /** Indexes into the old units, in order. */
  lines: number[];
  /** The new page it is stitched into, counted from 1. */
  page: number;
  /** Where the new page is cut, in page units from its top. */
  cut: number;
}

/** Finds every run of deleted lines and the place in the new file it belongs. */
export function removedRuns(ops: Op[], newUnits: PdfUnit[]): Run[] {
  const runs: Run[] = [];
  let lastNew = -1;
  let current: number[] | null = null;

  const close = () => {
    if (!current) return;
    const before = lastNew >= 0 ? newUnits[lastNew].anchor : null;
    const after =
      lastNew + 1 < newUnits.length ? newUnits[lastNew + 1].anchor : null;
    let page = 1;
    let cut = 0;

    if (after && before && before.page === after.page) {
      // Between two lines of the same page.
      page = after.page;
      cut = between(before, after);
    } else if (after && before) {
      // The line before ends the previous page: the run opens this one.
      page = after.page;
      cut = 0;
    } else if (after) {
      // Nothing before the run: just above the first line of the file.
      page = after.page;
      cut = Math.max(0, after.y - margin(after));
    } else if (before) {
      // Nothing after the run: just below the last line of the file.
      page = before.page;
      cut = bottom(before) + margin(before);
    }
    runs.push({ lines: current, page, cut });
    current = null;
  };

  for (const op of ops) {
    if (op.kind === "delete") {
      (current ??= []).push(op.a);
    } else {
      close();
      lastNew = op.b;
    }
  }
  close();

  return runs;
}

/**
 * The bands cut from the old pages for one run: one per old page the run
 * touches, each from the middle of the gap above its first line to the middle
 * of the gap below its last, across the full width.
 */
function oldBands(run: Run, oldUnits: PdfUnit[]): Segment[] {
  const bands: Segment[] = [];
  let start = 0;

  while (start < run.lines.length) {
    const page = oldUnits[run.lines[start]].anchor.page;
    let end = start;

    while (
      end + 1 < run.lines.length &&
      oldUnits[run.lines[end + 1]].anchor.page === page
    ) {
      end++;
    }
    const firstIndex = run.lines[start];
    const lastIndex = run.lines[end];
    const first = oldUnits[firstIndex].anchor;
    const last = oldUnits[lastIndex].anchor;
    const above = oldUnits[firstIndex - 1]?.anchor;
    const below = oldUnits[lastIndex + 1]?.anchor;
    const fromY =
      above && above.page === page
        ? between(above, first)
        : Math.max(0, first.y - margin(first));
    const toY =
      below && below.page === page
        ? between(last, below)
        : bottom(last) + margin(last);

    bands.push({ kind: "old", page, fromY, toY });
    start = end + 1;
  }

  return bands;
}

/**
 * Plans new page `page` (counted from 1) as an ordered list of segments: parts
 * of the new page, with bands of old pages stitched in where lines were
 * removed. With nothing removed it is one `new` segment over the whole page.
 * The heights add up to the page height plus the height of every band.
 */
export function planPage(
  page: number,
  pageHeight: number,
  ops: Op[],
  oldUnits: PdfUnit[],
  newUnits: PdfUnit[],
): Segment[] {
  const runs = removedRuns(ops, newUnits)
    .filter((run) => run.page === page)
    .map((run) => ({ ...run, cut: Math.min(Math.max(run.cut, 0), pageHeight) }))
    .sort((p, q) => p.cut - q.cut);
  const segments: Segment[] = [];
  let at = 0;

  for (const run of runs) {
    if (run.cut > at) segments.push({ kind: "new", fromY: at, toY: run.cut });
    segments.push(...oldBands(run, oldUnits));
    at = run.cut;
  }
  if (pageHeight > at)
    segments.push({ kind: "new", fromY: at, toY: pageHeight });

  return segments;
}

/**
 * Places the shading of one stitched page: every added line of new page
 * `page`, moved down by the height of every band above it, and every removed
 * line inside an old band. The first line of each run is marked `first`.
 */
export function placeBands(
  page: number,
  segments: Segment[],
  ops: Op[],
  oldUnits: PdfUnit[],
  newUnits: PdfUnit[],
): StitchedBand[] {
  const bands: StitchedBand[] = [];
  const deleted = new Set<number>();
  const firstAdded = new Set<number>();
  let previous: Op["kind"] | null = null;

  for (const op of ops) {
    if (op.kind === "delete") deleted.add(op.a);
    if (op.kind === "insert" && previous !== "insert") firstAdded.add(op.b);
    if (op.kind !== "delete") previous = op.kind;
  }

  let top = 0;

  segments.forEach((segment, i) => {
    const height = segment.toY - segment.fromY;
    const inside = (a: PdfAnchor, onPage: number) => {
      const centre = a.y + a.height / 2;

      return (
        a.page === onPage && centre >= segment.fromY && centre < segment.toY
      );
    };

    if (segment.kind === "new") {
      ops.forEach((op) => {
        if (op.kind !== "insert") return;
        const a = newUnits[op.b].anchor;

        if (!inside(a, page)) return;
        bands.push({
          top: top + a.y - segment.fromY,
          height: a.height,
          kind: "added",
          text: newUnits[op.b].text,
          first: firstAdded.has(op.b),
        });
      });
    } else {
      // A band right after a part of the new page starts a run.
      let first = i === 0 || segments[i - 1].kind === "new";

      oldUnits.forEach((unit, index) => {
        if (!deleted.has(index) || !inside(unit.anchor, segment.page)) return;
        bands.push({
          top: top + unit.anchor.y - segment.fromY,
          height: unit.anchor.height,
          kind: "removed",
          text: unit.text,
          first,
        });
        first = false;
      });
    }
    top += height;
  });

  return bands;
}
