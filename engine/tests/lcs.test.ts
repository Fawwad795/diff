import { describe, expect, it } from "vitest";

import {
  applyOps,
  DiffTooLargeError,
  editCount,
  lcsDiff,
  MAX_LCS_CELLS,
} from "../src/index.ts";

const letters = (word: string) => word.split("");

/** Diffs two words letter by letter and checks the ops rebuild the second one. */
function diffWords(from: string, to: string) {
  const a = letters(from);
  const b = letters(to);
  const ops = lcsDiff(a, b);

  expect(applyOps(a, b, ops)).toEqual(b);

  return ops;
}

describe("lcsDiff", () => {
  it("returns no ops for two empty arrays", () => {
    expect(lcsDiff([], [])).toEqual([]);
  });

  it("finds the 5 edits between ABCABBA and CBABAC", () => {
    expect(editCount(diffWords("ABCABBA", "CBABAC"))).toBe(5);
  });

  it("finds the 2 edits between ABCDEFGH and ABDEFXGH", () => {
    expect(editCount(diffWords("ABCDEFGH", "ABDEFXGH"))).toBe(2);
  });

  it("inserts everything when the old array is empty", () => {
    expect(diffWords("", "AB")).toEqual([
      { kind: "insert", b: 0 },
      { kind: "insert", b: 1 },
    ]);
  });

  it("deletes everything when the new array is empty", () => {
    expect(diffWords("AB", "")).toEqual([
      { kind: "delete", a: 0 },
      { kind: "delete", a: 1 },
    ]);
  });

  it("keeps everything when the arrays are equal", () => {
    expect(diffWords("AB", "AB")).toEqual([
      { kind: "equal", a: 0, b: 0 },
      { kind: "equal", a: 1, b: 1 },
    ]);
  });

  it("lists the ops in document order, a delete before the insert that replaces it", () => {
    expect(diffWords("ABC", "AXC")).toEqual([
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "insert", b: 1 },
      { kind: "equal", a: 2, b: 2 },
    ]);
  });

  it("replaces everything when the arrays share nothing", () => {
    expect(editCount(diffWords("ABC", "XY"))).toBe(5);
  });

  it("throws DiffTooLargeError for two arrays of 6,000 lines", () => {
    const a = Array.from({ length: 6000 }, (_, i) => `old ${i}`);
    const b = Array.from({ length: 6000 }, (_, i) => `new ${i}`);

    expect(() => lcsDiff(a, b)).toThrow(DiffTooLargeError);
  });

  it("accepts a table of exactly 25,000,000 cells and refuses one cell more", () => {
    expect(MAX_LCS_CELLS).toBe(25_000_000);

    // (4999 + 1) * (4999 + 1) = 25,000,000 cells: allowed.
    const a = Array.from({ length: 4999 }, () => "same");
    const ops = lcsDiff(a, a);
    expect(ops).toHaveLength(4999);
    expect(editCount(ops)).toBe(0);

    // (5000 + 1) * (4999 + 1) = 25,005,000 cells: refused.
    expect(() => lcsDiff([...a, "same"], a)).toThrow(DiffTooLargeError);
  });
});
