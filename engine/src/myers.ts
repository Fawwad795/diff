// Myers' greedy O(ND) difference algorithm.
// E. W. Myers, "An O(ND) Difference Algorithm and Its Variations",
// Algorithmica 1(2), 1986. This is the basic greedy version, not the
// linear-space refinement.

import type { Op } from "./types.ts";

import { DiffTooLargeError } from "./errors.ts";

/** The most edits myersDiff looks for before it gives up. */
export const MAX_EDITS = 5000;

/**
 * Returns a shortest list of edits that turns `a` into `b`.
 *
 * Picture a grid with `a` along the top and `b` down the side. A step right
 * deletes a[x], a step down inserts b[y], and a diagonal step keeps a line the
 * two share. Diagonal k holds the points with x - y = k. Round d finds, for
 * each diagonal, the furthest point that d edits can reach; the first round
 * that reaches the bottom-right corner gives the smallest number of edits, D.
 *
 * Time: O((N + M) D), where N and M are the lengths of `a` and `b`.
 * Space: O(D^2), because the frontier of every round is saved for the walk
 * back. Throws DiffTooLargeError when D passes `maxEdits`. The default,
 * MAX_EDITS, keeps the saved frontiers at about 100 MB.
 */
export function myersDiff(
  a: string[],
  b: string[],
  maxEdits = MAX_EDITS,
  stats?: { comparisons: number },
): Op[] {
  let comparisons = 0;
  const n = a.length;
  const m = b.length;
  const limit = Math.min(n + m, maxEdits);

  // v[k + offset] is the furthest x reached on diagonal k. One spare slot on
  // each side lets round d read diagonals -d - 1 and d + 1 without a check.
  const offset = limit + 1;
  const v = new Int32Array(2 * limit + 3);
  // frontiers[d][k + d] is v[k] after round d, for k from -d to d.
  const frontiers: Int32Array[] = [];

  for (let d = 0; d <= limit; d++) {
    for (let k = -d; k <= d; k += 2) {
      const down = movesDown(d, k, v[k - 1 + offset], v[k + 1 + offset]);
      let x = down ? v[k + 1 + offset] : v[k - 1 + offset] + 1;
      let y = x - k;

      while (x < n && y < m) {
        comparisons++;
        if (a[x] !== b[y]) break;
        x++;
        y++;
      }
      v[k + offset] = x;

      if (x >= n && y >= m) {
        frontiers.push(v.slice(offset - d, offset + d + 1));

        if (stats) stats.comparisons = comparisons;

        return traceBack(frontiers, n, m);
      }
    }
    frontiers.push(v.slice(offset - d, offset + d + 1));
  }

  throw new DiffTooLargeError(
    `The two files differ in more than ${maxEdits} places`,
  );
}

/**
 * The rule that picks the move onto diagonal k in round d. `below` is the
 * furthest x on diagonal k - 1, which a step right would continue, and
 * `above` is the furthest x on diagonal k + 1, which a step down would
 * continue. The lowest diagonal can only be reached by a step down and the
 * highest only by a step right, so on those the missing neighbour is not
 * looked at. Otherwise the move starts from whichever neighbour is further
 * along, and a tie goes right.
 */
export function movesDown(
  d: number,
  k: number,
  below: number,
  above: number,
): boolean {
  return k === -d || (k !== d && below < above);
}

/**
 * Walks from the bottom-right corner back to the top-left, one round at a
 * time, and returns the ops in document order. `frontiers[d][k + d]` is the
 * furthest x on diagonal k after round d.
 */
export function traceBack(frontiers: Int32Array[], n: number, m: number): Op[] {
  const ops: Op[] = [];
  let x = n;
  let y = m;

  for (let d = frontiers.length - 1; d > 0; d--) {
    const k = x - y;
    // The frontier of round d - 1 covers diagonals -(d - 1) to d - 1.
    const prev = frontiers[d - 1];
    const at = (diagonal: number) => prev[diagonal + d - 1];

    // The same choice round d made on this diagonal.
    const down = movesDown(d, k, at(k - 1), at(k + 1));
    const prevK = down ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;

    // The diagonal slide after the edit.
    const editX = down ? prevX : prevX + 1;

    while (x > editX) {
      x--;
      y--;
      ops.push({ kind: "equal", a: x, b: y });
    }
    if (down) ops.push({ kind: "insert", b: prevY });
    else ops.push({ kind: "delete", a: prevX });
    x = prevX;
    y = prevY;
  }

  // Round 0 is only the slide along the shared start.
  while (x > 0) {
    x--;
    y--;
    ops.push({ kind: "equal", a: x, b: y });
  }

  return ops.reverse();
}
