// A recording of Myers' algorithm, one small action at a time, for the
// Explain tab. It runs the same loop as myersDiff in myers.ts and shares its
// move rule and its walk back, so both make the same decisions.

import type { Op } from "./types.ts";

import { movesDown, traceBack } from "./myers.ts";

/** The most units per side myersSteps accepts. The Explain grid is small. */
export const MAX_STEP_UNITS = 40;

/** A point on the edit grid: x items of `a` and y items of `b` are done. */
export interface Point {
  x: number;
  y: number;
}

/** One small action of a run of Myers' algorithm. */
export type Step =
  /** Round d starts: it looks for the furthest points d edits can reach. */
  | { t: "round"; d: number }
  /**
   * The edit that enters diagonal k. `dir` is "start" for the first point of
   * round 0, "right" for a delete and "down" for an insert. `right` and
   * `down` are the x each choice would reach, or null when that choice does
   * not exist: on the lowest diagonal of a round, and on the highest.
   */
  | {
      t: "move";
      d: number;
      k: number;
      dir: "start" | "right" | "down";
      from: Point;
      to: Point;
      right: number | null;
      down: number | null;
    }
  /** a[x] is compared with b[y]. When they are the same the path slides on. */
  | { t: "compare"; d: number; k: number; x: number; y: number; same: boolean }
  /**
   * (x, y) is saved as the furthest point on diagonal k. `off` is true when
   * the diagonal has left the grid, so nothing was compared on it.
   */
  | { t: "save"; d: number; k: number; x: number; y: number; off: boolean }
  /** The bottom-right corner is reached: d is the smallest number of edits. */
  | { t: "done"; d: number }
  /** One op found on the walk back, from the last op to the first. */
  | { t: "back"; op: Op };

/**
 * Returns every step myersDiff(a, b) takes, in order: the rounds, then
 * `done`, then the walk back. Throws RangeError when either input has more
 * than MAX_STEP_UNITS units.
 */
export function myersSteps(a: string[], b: string[]): Step[] {
  const n = a.length;
  const m = b.length;

  if (n > MAX_STEP_UNITS || m > MAX_STEP_UNITS) {
    throw new RangeError(
      `myersSteps takes at most ${MAX_STEP_UNITS} units per side, got ${n} and ${m}`,
    );
  }

  return recordSearch(a, b, Infinity)!;
}

/** Record the complete search or decline the trace before it grows too large.
 * In that case Compare still supplies the full optimal path and measured stats. */
export function recordSearch(
  a: string[],
  b: string[],
  budget = 12000,
): Step[] | null {
  const n = a.length,
    m = b.length;

  if (Math.max(n, m) > budget) return null;
  const steps: Step[] = [];
  const limit = n + m;
  // v[k + offset] is the furthest x reached on diagonal k, as in myersDiff.
  const offset = limit + 1;
  const v = new Int32Array(2 * limit + 3);
  const frontiers: Int32Array[] = [];

  for (let d = 0; d <= limit; d++) {
    steps.push({ t: "round", d });

    // 0 - d, not -d: in round 0 that would put -0 into the steps.
    for (let k = 0 - d; k <= d; k += 2) {
      if (steps.length >= budget) return null;
      const below = v[k - 1 + offset];
      const above = v[k + 1 + offset];
      let x: number;

      if (d === 0) {
        x = 0;
        steps.push({
          t: "move",
          d,
          k,
          dir: "start",
          from: { x: 0, y: 0 },
          to: { x: 0, y: 0 },
          right: null,
          down: null,
        });
      } else {
        const down = movesDown(d, k, below, above);
        const fromX = down ? above : below;
        const fromK = down ? k + 1 : k - 1;

        x = down ? above : below + 1;
        steps.push({
          t: "move",
          d,
          k,
          dir: down ? "down" : "right",
          from: { x: fromX, y: fromX - fromK },
          to: { x, y: x - k },
          right: k === -d ? null : below + 1,
          down: k === d ? null : above,
        });
      }

      let y = x - k;

      while (x < n && y < m) {
        if (steps.length >= budget) return null;
        const same = a[x] === b[y];

        steps.push({ t: "compare", d, k, x, y, same });
        if (!same) break;
        x++;
        y++;
      }
      v[k + offset] = x;
      steps.push({ t: "save", d, k, x, y, off: x > n || y > m });

      if (x >= n && y >= m) {
        frontiers.push(v.slice(offset - d, offset + d + 1));
        steps.push({ t: "done", d });

        const ops = traceBack(frontiers, n, m);

        if (steps.length + ops.length > budget) return null;
        for (let i = ops.length - 1; i >= 0; i--) {
          steps.push({ t: "back", op: ops[i] });
        }

        return steps;
      }
    }
    frontiers.push(v.slice(offset - d, offset + d + 1));
  }

  // Not reached: n + m edits always turn `a` into `b`.
  throw new Error("myersSteps found no path");
}
