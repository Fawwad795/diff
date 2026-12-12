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

/**
 * The most word edits wordDiff looks for. Two lines further apart than this
 * changed as a whole, and the cap keeps a pair of long, unrelated lines from
 * costing more than a few milliseconds.
 */
export const MAX_WORD_EDITS = 1000;

// Words as Unicode defines them (UAX #29), so accents and vowel signs stay
// inside their word, Chinese and Japanese split into words without spaces,
// and an emoji or flag is never cut in two. Every current browser has
// Intl.Segmenter (Firefox since version 125); where it is missing, lines keep
// their shading and no words are marked.
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : undefined;

const SPACE = /^\s+$/u;

/**
 * Splits a line into words. A word as above, or any other piece that is not
 * a space, such as a comma, is a token of its own, so "Monday," is "Monday"
 * and ",". Spaces are left out.
 */
function tokens(line: string, words: Intl.Segmenter): Token[] {
  const out: Token[] = [];

  for (const { segment, index } of words.segment(line)) {
    if (SPACE.test(segment)) continue;
    out.push({ text: segment, start: index, end: index + segment.length });
  }

  return out;
}

/**
 * When the words match but the lines do not, only the spacing changed. Each
 * line has one gap before, between and after its words; this returns the
 * gaps that differ from their partner, leaving out empty ones.
 */
function spacing(
  oldLine: string,
  oldTokens: Token[],
  newLine: string,
  newTokens: Token[],
): WordDiff {
  const gap = (line: string, all: Token[], i: number): Range => ({
    start: i === 0 ? 0 : all[i - 1].end,
    end: i === all.length ? line.length : all[i].start,
  });
  const text = (line: string, { start, end }: Range) => line.slice(start, end);
  const out: WordDiff = { old: [], new: [] };

  for (let i = 0; i <= oldTokens.length; i++) {
    const before = gap(oldLine, oldTokens, i);
    const after = gap(newLine, newTokens, i);

    if (text(oldLine, before) === text(newLine, after)) continue;
    if (before.end > before.start) out.old.push(before);
    if (after.end > after.start) out.new.push(after);
  }

  return out;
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
 * character ranges that changed in each line.
 *
 * Spacing is compared only when no word changed: then the gaps that changed
 * are marked, so a line that only gained a space still shows where. When
 * words changed, a change in the spacing around them is not marked.
 *
 * Returns no ranges when the lines share no word: then the whole line
 * changed, which the line's own shading already says. The same goes for two
 * lines more than MAX_WORD_EDITS word edits apart.
 */
export function wordDiff(oldLine: string, newLine: string): WordDiff {
  if (!segmenter || oldLine === newLine) return { old: [], new: [] };

  const oldTokens = tokens(oldLine, segmenter);
  const newTokens = tokens(newLine, segmenter);
  let ops: Op[];

  try {
    ops = myersDiff(
      oldTokens.map((token) => token.text),
      newTokens.map((token) => token.text),
      MAX_WORD_EDITS,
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

  if (deleted.length === 0 && inserted.length === 0) {
    return spacing(oldLine, oldTokens, newLine, newTokens);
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
