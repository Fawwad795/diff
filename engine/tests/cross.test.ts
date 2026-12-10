// Cross-checks the two diff functions against each other on random input.
// They may return different edit lists, but both lists must be valid and
// both must be shortest, so their edit counts must match.

import { describe, expect, it } from "vitest";

import type { DiffFn, Op } from "../src/index.ts";

import { applyOps, editCount, lcsDiff, myersDiff } from "../src/index.ts";

const SEED = 20261205;
const PAIRS = 500;
const MAX_LENGTH = 60;
const SYMBOLS = ["A", "B", "C", "D"];
// The old side of the first pair and the new side of the last one, for this seed.
const FIRST_A = "ABBADBDDCBBDBABBCACAACDAA";
const LAST_B = "DAAAACAD";

const diffs: [name: string, diff: DiffFn][] = [
  ["myersDiff", myersDiff],
  ["lcsDiff", lcsDiff],
];

/**
 * A small seeded random number generator (mulberry32). The same seed always
 * gives the same numbers, in [0, 1), so every run tests the same pairs.
 */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds the random pairs: lengths from 0 to MAX_LENGTH, drawn from SYMBOLS. */
function randomPairs(seed: number): [a: string[], b: string[]][] {
  const random = seededRandom(seed);
  const randomArray = () =>
    Array.from(
      { length: Math.floor(random() * (MAX_LENGTH + 1)) },
      () => SYMBOLS[Math.floor(random() * SYMBOLS.length)],
    );

  return Array.from({ length: PAIRS }, () => [randomArray(), randomArray()]);
}

/**
 * Checks that `ops` is a valid edit script from `a` to `b`: applyOps rebuilds
 * `b`, every index of `a` and of `b` is used exactly once and in order, and
 * each equal step joins two items that really are equal.
 */
function expectValid(a: string[], b: string[], ops: Op[]) {
  expect(applyOps(a, b, ops)).toEqual(b);

  let nextA = 0;
  let nextB = 0;

  for (const op of ops) {
    if (op.kind !== "insert") expect(op.a).toBe(nextA++);
    if (op.kind !== "delete") expect(op.b).toBe(nextB++);
    if (op.kind === "equal") expect(a[op.a]).toBe(b[op.b]);
  }

  expect(nextA).toBe(a.length);
  expect(nextB).toBe(b.length);
}

describe("the random pairs", () => {
  const pairs = randomPairs(SEED);

  it("are the same 500 pairs on every run", () => {
    expect(pairs).toHaveLength(500);
    expect(randomPairs(SEED)).toEqual(pairs);
    // Pinned values: they change only if the seed or the generator changes.
    expect(pairs[0][0].join("")).toBe(FIRST_A);
    expect(pairs[499][1].join("")).toBe(LAST_B);
  });

  it("have lengths from 0 to 60 and only 4 symbols", () => {
    const lengths = pairs.flat().map((side) => side.length);

    expect(Math.min(...lengths)).toBe(0);
    expect(Math.max(...lengths)).toBe(60);
    expect(new Set(pairs.flat(2))).toEqual(new Set(SYMBOLS));
  });
});

describe("myersDiff against lcsDiff on 500 random pairs", () => {
  const pairs = randomPairs(SEED);

  it.each(diffs)("%s returns a valid edit script for every pair", (_, diff) => {
    for (const [a, b] of pairs) {
      expectValid(a, b, diff(a, b));
    }
  });

  it("both find the same number of edits for every pair", () => {
    for (const [a, b] of pairs) {
      const myers = editCount(myersDiff(a, b));
      const lcs = editCount(lcsDiff(a, b));

      // The message names the pair, so a disagreement can be reported.
      expect(myers, `a = ${a.join("")}, b = ${b.join("")}`).toBe(lcs);
    }
  });
});

describe.each(diffs)("%s edge cases", (_, diff) => {
  /** Diffs two words letter by letter, checks the result and returns the edit count. */
  function edits(from: string, to: string): number {
    const a = from.split("");
    const b = to.split("");
    const ops = diff(a, b);

    expectValid(a, b, ops);

    return editCount(ops);
  }

  it("inserts every line when the old side is empty", () => {
    expect(edits("", "ABCD")).toBe(4);
  });

  it("deletes every line when the new side is empty", () => {
    expect(edits("ABCD", "")).toBe(4);
  });

  it("replaces every line when every line is different", () => {
    expect(edits("ABCD", "WXYZ")).toBe(8);
  });

  it("finds no edits when every line is the same symbol", () => {
    expect(edits("AAAAA", "AAAAA")).toBe(0);
  });

  it("finds only the length difference when both sides repeat one symbol", () => {
    expect(edits("AAAAA", "AA")).toBe(3);
    expect(edits("AA", "AAAAA")).toBe(3);
  });

  it("finds one insert at the start", () => {
    const ops = diff(["B", "C", "D"], ["A", "B", "C", "D"]);

    expect(ops.filter((op) => op.kind !== "equal")).toEqual([
      { kind: "insert", b: 0 },
    ]);
  });

  it("finds one insert at the end", () => {
    const ops = diff(["A", "B", "C"], ["A", "B", "C", "D"]);

    expect(ops.filter((op) => op.kind !== "equal")).toEqual([
      { kind: "insert", b: 3 },
    ]);
  });
});
