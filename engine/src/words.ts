// Word-level detail for changed lines: which words changed between an old
// line and the new line that replaced it, and which lines to pair up.

import type { Op } from "./types.ts";

import { DiffTooLargeError } from "./errors.ts";
import { myersDiff } from "./myers.ts";

/** A stretch of a line, as character offsets. `end` is not included. */
export interface Range {
  start: number;
  end: number;
}

/** The changed stretches of an old line and of the line that replaced it. */
export interface WordDiff {
  old: Range[];
  new: Range[];
}

/** A word and where it sits in its line. */
interface Token extends Range {
  text: string;
}

// A word is a run of letters, digits and underscores. Any other character
// that is not a space is a word of its own, so "Monday," is "Monday" and ",".
const WORD = /[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;

function tokens(line: string): Token[] {
  return Array.from(line.matchAll(WORD), (match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }));
}

/**
 * The ranges of the tokens at `changed`, a rising list of token indexes.
 * Changed tokens next to each other become one range, which then covers the
 * space between them too.
 */
function ranges(all: Token[], changed: number[]): Range[] {
  const out: Range[] = [];
  let previous = -2;

  for (const index of changed) {
    if (index === previous + 1) out[out.length - 1].end = all[index].end;
    else out.push({ start: all[index].start, end: all[index].end });
    previous = index;
  }

  return out;
}

/**
 * Splits both lines into words, runs myersDiff on them and returns the
 * character ranges that changed in each line. Spacing is not compared.
 *
 * Returns no ranges when the lines share no word: then the whole line
 * changed, which the line's own shading already says. The same goes for two
 * lines too far apart for myersDiff.
 */
export function wordDiff(oldLine: string, newLine: string): WordDiff {
  const oldTokens = tokens(oldLine);
  const newTokens = tokens(newLine);
  let ops: Op[];

  try {
    ops = myersDiff(
      oldTokens.map((token) => token.text),
      newTokens.map((token) => token.text),
    );
  } catch (error) {
    if (error instanceof DiffTooLargeError) return { old: [], new: [] };
    throw error;
  }

  const deleted: number[] = [];
  const inserted: number[] = [];
  let shared = 0;

  for (const op of ops) {
    if (op.kind === "delete") deleted.push(op.a);
    else if (op.kind === "insert") inserted.push(op.b);
    else shared++;
  }

  if (shared === 0) return { old: [], new: [] };

  return { old: ranges(oldTokens, deleted), new: ranges(newTokens, inserted) };
}

/** An old line and the new line that replaced it, as indexes into a and b. */
export interface LinePair {
  a: number;
  b: number;
}

/**
 * Pairs changed lines by position. In each run of deletes followed by
 * inserts, the first deleted line goes with the first inserted line, the
 * second with the second, and so on. Lines left over have no partner.
 */
export function pairChangedLines(ops: readonly Op[]): LinePair[] {
  const pairs: LinePair[] = [];
  let i = 0;

  while (i < ops.length) {
    const deletes: number[] = [];
    const inserts: number[] = [];

    for (let op = ops[i]; op?.kind === "delete"; op = ops[++i]) {
      deletes.push(op.a);
    }
    for (let op = ops[i]; op?.kind === "insert"; op = ops[++i]) {
      inserts.push(op.b);
    }

    const count = Math.min(deletes.length, inserts.length);

    for (let j = 0; j < count; j++) {
      pairs.push({ a: deletes[j], b: inserts[j] });
    }
    if (ops[i]?.kind === "equal") i++;
  }

  return pairs;
}
