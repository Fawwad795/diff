// Turns the steps of a Myers run into what the Explain tab shows: the picture
// on the grid after any number of steps, and a caption for each step. Nothing
// here touches the page, so stepping backward is just replaying fewer steps.

import type { Op, Point, Step } from "@diff/engine";

/** The most lines of each open file the Explain tab steps through. */
export const MAX_LINES = 12;

export interface Preset {
  id: string;
  a: string[];
  b: string[];
}

/** The two worked examples. Each letter is one item. */
export const PRESETS: Preset[] = [
  { id: "abcdefgh", a: [..."ABCDEFGH"], b: [..."ABDEFXGH"] },
  { id: "abcabba", a: [..."ABCABBA"], b: [..."CBABAC"] },
];

/** The first MAX_LINES items of a file. */
export function firstLines<T>(lines: T[]): T[] {
  return lines.slice(0, MAX_LINES);
}

/** One straight piece of a path on the grid, drawn in round `d`. */
export interface Segment {
  from: Point;
  to: Point;
  d: number;
}

/** What the grid and the panels show after some steps. */
export interface Picture {
  /** The current round, or null before the first step. */
  d: number | null;
  /** The diagonal being worked on, or null between diagonals. */
  k: number | null;
  /** Where the path is now. It can be off the grid. */
  point: Point | null;
  /** The compared cells, keyed "x,y": true when the two items are the same. */
  cells: Map<string, boolean>;
  comparisons: number;
  /** Every edit and slide so far that stays on the grid. */
  segments: Segment[];
  /** The furthest x saved on each diagonal, lowest diagonal first. */
  frontier: { k: number; x: number }[];
  /** The number of edits, once the corner is reached. */
  edits: number | null;
  /** The path of the walk back so far, from the bottom-right corner. */
  backSegments: { from: Point; to: Point }[];
  /** The edits in document order, once the walk back is complete. */
  ops: Op[] | null;
  /** True once every step has been replayed. */
  finished: boolean;
}

/** The picture after the first `count` steps. */
export function replay(steps: Step[], count: number): Picture {
  const upTo = Math.max(0, Math.min(count, steps.length));
  const cells = new Map<string, boolean>();
  const segments: Segment[] = [];
  const saved = new Map<number, number>();
  const backSegments: { from: Point; to: Point }[] = [];
  const backOps: Op[] = [];
  let d: number | null = null;
  let k: number | null = null;
  let point: Point | null = null;
  let comparisons = 0;
  let edits: number | null = null;
  // The corner of the grid, known once the path reaches it.
  let corner: Point | null = null;

  for (let i = 0; i < upTo; i++) {
    const step = steps[i];

    switch (step.t) {
      case "round":
        d = step.d;
        k = null;
        break;

      case "move":
        k = step.k;
        point = step.to;
        if (step.dir !== "start") {
          segments.push({ from: step.from, to: step.to, d: step.d });
        }
        break;

      case "compare":
        comparisons++;
        cells.set(`${step.x},${step.y}`, step.same);
        if (step.same) {
          const to = { x: step.x + 1, y: step.y + 1 };

          segments.push({ from: { x: step.x, y: step.y }, to, d: step.d });
          point = to;
        } else {
          point = { x: step.x, y: step.y };
        }
        break;

      case "save":
        saved.set(step.k, step.x);
        point = { x: step.x, y: step.y };
        break;

      case "done":
        edits = step.d;
        k = null;
        corner = point;
        break;

      case "back": {
        const from: Point = point!;
        const { kind } = step.op;
        const to = {
          x: from.x - (kind === "insert" ? 0 : 1),
          y: from.y - (kind === "delete" ? 0 : 1),
        };

        backSegments.push({ from, to });
        backOps.push(step.op);
        point = to;
        break;
      }
    }
  }

  const finished = upTo === steps.length;

  return {
    d,
    k,
    point,
    cells,
    comparisons,
    // A move off the grid has nothing to draw. Until the corner is known,
    // every point is kept: the grid clips what lies outside it.
    segments: corner
      ? segments.filter((s) => s.to.x <= corner!.x && s.to.y <= corner!.y)
      : segments,
    frontier: [...saved]
      .map(([diagonal, x]) => ({ k: diagonal, x }))
      .sort((p, q) => p.k - q.k),
    edits,
    backSegments,
    ops: finished && edits !== null ? backOps.reverse() : null,
    finished,
  };
}

const QUOTE_LENGTH = 30;

/** An item in quotes, shortened when it is a long line. */
function quote(item: string): string {
  const text =
    item.length > QUOTE_LENGTH ? item.slice(0, QUOTE_LENGTH - 1) + "…" : item;

  return `“${text}”`;
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** One sentence that says what `step` does. `a` and `b` are the two inputs. */
export function caption(step: Step, a: string[], b: string[]): string {
  switch (step.t) {
    case "round":
      return step.d === 0
        ? "Round 0: see how far the two texts match with no edits at all."
        : `Round ${step.d}: find the furthest point each diagonal can reach with ${plural(step.d, "edit")}.`;

    case "move": {
      if (step.dir === "start") {
        return "Start at the top-left corner, before the first item of either text.";
      }

      const down = step.dir === "down";
      const item = down ? b[step.from.y] : a[step.from.x];

      // The step runs past the end of a text, so there is no item to name.
      if (item === undefined) {
        return `Diagonal ${step.k}: step ${step.dir}, past the end of the ${down ? "new" : "old"} text.`;
      }
      if (down && step.right === null) {
        return `Diagonal ${step.k} is the lowest this round, so the only way onto it is a step down, which inserts ${quote(item)}.`;
      }
      if (!down && step.down === null) {
        return `Diagonal ${step.k} is the highest this round, so the only way onto it is a step right, which deletes ${quote(item)}.`;
      }

      return down
        ? `Diagonal ${step.k}: step down, inserting ${quote(item)}, because that reaches x = ${step.down}, at least as far as stepping right (x = ${step.right}).`
        : `Diagonal ${step.k}: step right, deleting ${quote(item)}, because that reaches x = ${step.right} and stepping down only reaches x = ${step.down}.`;
    }

    case "compare":
      return step.same
        ? `${quote(a[step.x])} matches ${quote(b[step.y])}, so the path slides along the diagonal for free.`
        : `${quote(a[step.x])} and ${quote(b[step.y])} differ, so the path stops here.`;

    case "save":
      return step.off
        ? `Diagonal ${step.k} has left the grid, so x = ${step.x} is saved without comparing anything.`
        : `Save x = ${step.x} as the furthest point on diagonal ${step.k}.`;

    case "done":
      return `The path reached the bottom-right corner, so the shortest edit script has ${plural(step.d, "edit")}.`;

    case "back":
      if (step.op.kind === "equal") {
        return `Walking back: ${quote(a[step.op.a])} is in both texts, so it is kept.`;
      }

      return step.op.kind === "delete"
        ? `Walking back: ${quote(a[step.op.a])} is deleted from the old text.`
        : `Walking back: ${quote(b[step.op.b])} is inserted from the new text.`;
  }
}
