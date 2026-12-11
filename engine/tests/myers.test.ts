import { describe, expect, it } from "vitest";

import {
  applyOps,
  DiffTooLargeError,
  editCount,
  myersDiff,
} from "../src/index.ts";

const letters = (word: string) => word.split("");

/** Diffs two words letter by letter and checks the ops rebuild the second one. */
function diffWords(from: string, to: string) {
  const a = letters(from);
  const b = letters(to);
  const ops = myersDiff(a, b);

  expect(applyOps(a, b, ops)).toEqual(b);

  return ops;
}

describe("myersDiff", () => {
  it("returns no ops for two empty arrays", () => {
    expect(myersDiff([], [])).toEqual([]);
  });

  it("finds the 5 edits between ABCABBA and CBABAC (the example in Myers' paper)", () => {
    expect(editCount(diffWords("ABCABBA", "CBABAC"))).toBe(5);
  });

  it("finds the 2 edits between ABCDEFGH and ABDEFXGH", () => {
    expect(editCount(diffWords("ABCDEFGH", "ABDEFXGH"))).toBe(2);
  });

  it("inserts everything when the old array is empty", () => {
    const ops = diffWords("", "AB");

    expect(ops).toEqual([
      { kind: "insert", b: 0 },
      { kind: "insert", b: 1 },
    ]);
  });

  it("deletes everything when the new array is empty", () => {
    const ops = diffWords("AB", "");

    expect(ops).toEqual([
      { kind: "delete", a: 0 },
      { kind: "delete", a: 1 },
    ]);
  });

  it("lists the ops in document order with matching indexes", () => {
    expect(diffWords("ABC", "AXC")).toEqual([
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "insert", b: 1 },
      { kind: "equal", a: 2, b: 2 },
    ]);
  });

  it("returns 1,000 equal ops for two identical arrays of 1,000 lines", () => {
    const lines = Array.from({ length: 1000 }, (_, i) => `line ${i}`);
    const ops = myersDiff(lines, [...lines]);

    expect(ops).toHaveLength(1000);
    expect(ops.every((op) => op.kind === "equal")).toBe(true);
    expect(applyOps(lines, lines, ops)).toEqual(lines);
  });

  it("handles a change in the middle of a long file", () => {
    const a = Array.from({ length: 2000 }, (_, i) => `line ${i}`);
    const b = [...a.slice(0, 900), "new line", ...a.slice(905)];
    const ops = myersDiff(a, b);

    expect(applyOps(a, b, ops)).toEqual(b);
    expect(editCount(ops)).toBe(6);
  });

  it("throws DiffTooLargeError for two arrays of 3,000 lines with nothing in common", () => {
    const a = Array.from({ length: 3000 }, (_, i) => `old ${i}`);
    const b = Array.from({ length: 3000 }, (_, i) => `new ${i}`);

    expect(() => myersDiff(a, b)).toThrow(DiffTooLargeError);
  });

  it("takes a lower cap when one is given", () => {
    const a = ["a", "b", "c"];
    const b = ["x", "y", "z"];

    expect(() => myersDiff(a, b, 5)).toThrow(DiffTooLargeError);
    expect(editCount(myersDiff(a, b, 6))).toBe(6);
  });

  it("still answers when the edit count is exactly at the cap", () => {
    const a = Array.from({ length: 2500 }, (_, i) => `old ${i}`);
    const b = Array.from({ length: 2500 }, (_, i) => `new ${i}`);
    const ops = myersDiff(a, b);

    expect(editCount(ops)).toBe(5000);
    expect(applyOps(a, b, ops)).toEqual(b);
  });
});
