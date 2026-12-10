// The classic longest-common-subsequence diff, by dynamic programming.
// This is the plain O(NM) version, kept unoptimised on purpose: it is the
// baseline that Myers' algorithm is measured against.

import type { Op } from "./types.ts";

import { DiffTooLargeError } from "./errors.ts";

/**
 * The most line pairs lcsDiff compares, N * M: 25 million, so two files of
 * 5,000 lines each are the largest it accepts. The table it builds has one
 * extra row and column of zeros, about 100 MB of 4-byte cells.
 */
export const MAX_LCS_CELLS = 25_000_000;

/**
 * Returns a shortest list of edits that turns `a` into `b`.
 *
 * L[i][j] is the length of the longest common subsequence of the first i
 * items of `a` and the first j items of `b`:
 *
 *   L[i][j] = L[i-1][j-1] + 1                when a[i-1] equals b[j-1]
 *   L[i][j] = max(L[i-1][j], L[i][j-1])      otherwise
 *
 * Row 0 and column 0 are all zeros. The items on a longest common subsequence
 * are kept and everything else is an edit, so the edit count is
 * N + M - 2 * L[N][M].
 *
 * Time and space: O(NM), where N and M are the lengths of `a` and `b`.
 * Throws DiffTooLargeError when N * M passes MAX_LCS_CELLS.
 */
export function lcsDiff(a: string[], b: string[]): Op[] {
  const n = a.length;
  const m = b.length;
  const width = m + 1;
  const cells = (n + 1) * width;

  if (n * m > MAX_LCS_CELLS) {
    throw new DiffTooLargeError(
      `The two files need ${n * m} line comparisons, above the limit of ${MAX_LCS_CELLS}`,
    );
  }

  // The table as one flat array: L[i][j] is table[i * width + j].
  const table = new Int32Array(cells);

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const at = i * width + j;

      if (a[i - 1] === b[j - 1]) {
        table[at] = table[at - width - 1] + 1;
      } else {
        table[at] = Math.max(table[at - width], table[at - 1]);
      }
    }
  }

  return traceBack(table, a, b);
}

/**
 * Walks from the bottom-right cell back to the top-left and returns the ops
 * in document order. On a tie the walk takes the insert first, so in the
 * finished list a delete comes before the insert that replaces it, the same
 * order myersDiff uses.
 */
function traceBack(table: Int32Array, a: string[], b: string[]): Op[] {
  const width = b.length + 1;
  const ops: Op[] = [];
  let i = a.length;
  let j = b.length;

  while (i > 0 || j > 0) {
    const at = i * width + j;

    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      i--;
      j--;
      ops.push({ kind: "equal", a: i, b: j });
    } else if (j > 0 && (i === 0 || table[at - 1] >= table[at - width])) {
      j--;
      ops.push({ kind: "insert", b: j });
    } else {
      i--;
      ops.push({ kind: "delete", a: i });
    }
  }

  return ops.reverse();
}
