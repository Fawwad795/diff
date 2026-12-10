import { describe, expect, it } from "vitest";

import type { Op } from "../src/index.ts";

import { myersDiff, pairChangedLines, wordDiff } from "../src/index.ts";

/** The pieces of `line` that the ranges cover. */
const marked = (line: string, ranges: { start: number; end: number }[]) =>
  ranges.map((r) => line.slice(r.start, r.end));

/** The marked pieces of both lines. */
function words(oldLine: string, newLine: string) {
  const diff = wordDiff(oldLine, newLine);

  return [marked(oldLine, diff.old), marked(newLine, diff.new)];
}

describe("wordDiff", () => {
  it("marks only Monday in the old line and only Tuesday in the new line", () => {
    expect(wordDiff("Exam on Monday 9am", "Exam on Tuesday 9am")).toEqual({
      old: [{ start: 8, end: 14 }],
      new: [{ start: 8, end: 15 }],
    });
  });

  it("returns no ranges for two identical lines", () => {
    expect(wordDiff("Exam on Monday 9am", "Exam on Monday 9am")).toEqual({
      old: [],
      new: [],
    });
  });

  it("marks a word that was only added", () => {
    expect(words("Exam on Monday", "Exam on Monday morning")).toEqual([
      [],
      ["morning"],
    ]);
  });

  it("marks a word that was only removed", () => {
    expect(words("Exam on Monday morning", "Exam on Monday")).toEqual([
      ["morning"],
      [],
    ]);
  });

  it("marks changed words next to each other as one range, space included", () => {
    expect(words("CS301 Mon 9 Dec Room 12", "CS301 Tue 10 Dec Room 12")).toEqual(
      [["Mon 9"], ["Tue 10"]],
    );
  });

  it("marks separate changes separately", () => {
    expect(words("CS301 Mon 9 Dec Room 12", "CS301 Tue 9 Dec Room 14")).toEqual([
      ["Mon", "12"],
      ["Tue", "14"],
    ]);
  });

  it("leaves punctuation next to a changed word unmarked", () => {
    expect(words("Monday, 9am (Hall A)", "Tuesday, 9am (Hall B)")).toEqual([
      ["Monday", "A"],
      ["Tuesday", "B"],
    ]);
  });

  it("marks a change in punctuation alone", () => {
    expect(words("09:00", "09.00")).toEqual([[":"], ["."]]);
  });

  it("ignores a change in the spacing between words", () => {
    expect(wordDiff("Exam  on\tMonday", "Exam on Monday")).toEqual({
      old: [],
      new: [],
    });
  });

  it("gives ranges as character offsets into each line", () => {
    const diff = wordDiff("  Exam   Monday", "Exam Tuesday");

    expect(diff.old).toEqual([{ start: 9, end: 15 }]);
    expect(diff.new).toEqual([{ start: 5, end: 12 }]);
  });

  it("returns no ranges when the lines share no word, since the whole line changed", () => {
    expect(wordDiff("Exam on Monday", "Holiday")).toEqual({ old: [], new: [] });
    expect(wordDiff("", "Holiday")).toEqual({ old: [], new: [] });
  });

  it("handles letters outside English", () => {
    expect(words("café ouvert lundi", "café fermé lundi")).toEqual([
      ["ouvert"],
      ["fermé"],
    ]);
  });

  it("returns no ranges when the lines are too different to diff", () => {
    const oldLine = Array.from({ length: 3000 }, (_, i) => `a${i}`).join(" ");
    const newLine = Array.from({ length: 3000 }, (_, i) => `b${i}`).join(" ");

    expect(wordDiff(`same ${oldLine}`, `same ${newLine}`)).toEqual({
      old: [],
      new: [],
    });
  });
});

describe("pairChangedLines", () => {
  const del = (a: number): Op => ({ kind: "delete", a });
  const ins = (b: number): Op => ({ kind: "insert", b });
  const eq = (a: number, b: number): Op => ({ kind: "equal", a, b });

  it("pairs the first deleted line with the first inserted line, and so on", () => {
    expect(
      pairChangedLines([eq(0, 0), del(1), del(2), ins(1), ins(2), eq(3, 3)]),
    ).toEqual([
      { a: 1, b: 1 },
      { a: 2, b: 2 },
    ]);
  });

  it("gives a deleted line with no inserted partner no pair", () => {
    expect(pairChangedLines([eq(0, 0), del(1), eq(2, 1)])).toEqual([]);
  });

  it("gives an inserted line with no deleted partner no pair", () => {
    expect(pairChangedLines([eq(0, 0), ins(1), eq(1, 2)])).toEqual([]);
  });

  it("leaves the extra deleted lines of a longer run unpaired", () => {
    expect(pairChangedLines([del(0), del(1), del(2), ins(0)])).toEqual([
      { a: 0, b: 0 },
    ]);
  });

  it("leaves the extra inserted lines of a longer run unpaired", () => {
    expect(pairChangedLines([del(0), ins(0), ins(1), ins(2)])).toEqual([
      { a: 0, b: 0 },
    ]);
  });

  it("pairs each run on its own", () => {
    expect(
      pairChangedLines([del(0), ins(0), eq(1, 1), del(2), ins(2)]),
    ).toEqual([
      { a: 0, b: 0 },
      { a: 2, b: 2 },
    ]);
  });

  it("starts a new run when deletes follow inserts with nothing between", () => {
    expect(pairChangedLines([del(0), ins(0), del(1), ins(1)])).toEqual([
      { a: 0, b: 0 },
      { a: 1, b: 1 },
    ]);
  });

  it("does not pair inserts with the deletes that come after them", () => {
    expect(pairChangedLines([ins(0), del(0), eq(1, 1)])).toEqual([]);
  });

  it("returns no pairs for no ops or only equal ops", () => {
    expect(pairChangedLines([])).toEqual([]);
    expect(pairChangedLines([eq(0, 0), eq(1, 1)])).toEqual([]);
  });

  it("pairs the changed line of a real diff", () => {
    const a = ["CS301 Mon", "CS302 Tue", "CS303 Wed"];
    const b = ["CS301 Mon", "CS302 Thu", "CS303 Wed"];

    expect(pairChangedLines(myersDiff(a, b))).toEqual([{ a: 1, b: 1 }]);
  });
});
