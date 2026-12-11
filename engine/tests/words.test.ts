import { describe, expect, it } from "vitest";

import type { Op } from "../src/index.ts";

import {
  MAX_WORD_EDITS,
  myersDiff,
  pairChangedLines,
  wordDiff,
} from "../src/index.ts";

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
    expect(words("Rooms 4, 5", "Rooms 4; 5")).toEqual([[","], [";"]]);
    expect(words("Starts 09:00", "Starts 09-00")).toEqual([[":"], ["-"]]);
  });

  it("ignores a change in the spacing next to words that changed", () => {
    expect(words("Exam  on\tMonday", "Exam on Tuesday")).toEqual([
      ["Monday"],
      ["Tuesday"],
    ]);
  });

  it("marks the spacing that changed when no word changed", () => {
    expect(words("Exam  on\tMonday", "Exam on Monday")).toEqual([
      ["  ", "\t"],
      [" ", " "],
    ]);
  });

  it("marks a change in indentation", () => {
    expect(wordDiff("    return x;", "  return x;")).toEqual({
      old: [{ start: 0, end: 4 }],
      new: [{ start: 0, end: 2 }],
    });
  });

  it("marks only the new space when a space was added where there was none", () => {
    expect(wordDiff("Hall A,B", "Hall A, B")).toEqual({
      old: [],
      new: [{ start: 7, end: 8 }],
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

  it("keeps accents written as separate marks inside their word", () => {
    // "e" followed by a combining acute accent, not the single letter é.
    expect(words("cafe\u0301 ouvert", "cafe\u0301 ferme\u0301")).toEqual([
      ["ouvert"],
      ["ferme\u0301"],
    ]);
  });

  it("keeps vowel signs inside Hindi and Urdu words", () => {
    expect(words("नमस्ते दुनिया", "नमस्ते संसार")).toEqual([
      ["दुनिया"],
      ["संसार"],
    ]);
    expect(words("کتاب پڑھیں", "کتاب لکھیں")).toEqual([["پڑھیں"], ["لکھیں"]]);
  });

  it("finds words in Chinese, which has no spaces", () => {
    expect(words("我喜欢吃苹果", "我喜欢吃香蕉")).toEqual([["苹果"], ["香蕉"]]);
  });

  it("never cuts an emoji or a flag in two", () => {
    expect(words("Team 🇵🇰 won", "Team 🇵🇱 won")).toEqual([["🇵🇰"], ["🇵🇱"]]);
    expect(words("Family 👨‍👩‍👧 trip", "Family 👨‍👩‍👦 trip")).toEqual([
      ["👨‍👩‍👧"],
      ["👨‍👩‍👦"],
    ]);
  });

  it("treats a word with an apostrophe as one word", () => {
    expect(words("I don't agree", "I can't agree")).toEqual([
      ["don't"],
      ["can't"],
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

  it("still marks a small change inside a very long line", () => {
    const line = Array.from({ length: 20000 }, (_, i) => `w${i}`).join(" ");

    expect(words(line, line.replace("w500 ", "W500 "))).toEqual([
      ["w500"],
      ["W500"],
    ]);
  });

  it(`gives up past ${MAX_WORD_EDITS} word edits`, () => {
    const line = (n: number, tag: string) =>
      Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");
    const near = MAX_WORD_EDITS / 2 - 1;
    const past = MAX_WORD_EDITS / 2 + 1;

    expect(
      wordDiff(`same ${line(near, "a")}`, `same ${line(near, "b")}`).old,
    ).toHaveLength(1);
    expect(
      wordDiff(`same ${line(past, "a")}`, `same ${line(past, "b")}`),
    ).toEqual({ old: [], new: [] });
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
