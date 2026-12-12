import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { myersDiff } from "@diff/engine";
import { describe, expect, it } from "vitest";

import { splitLines } from "../../src/adapters/text";
import {
  buildRows,
  collapseRows,
  Segment,
  splitByMarks,
} from "../../src/viewer/textRows";

function rowsFor(oldText: string, newText: string) {
  const oldUnits = splitLines(oldText);
  const newUnits = splitLines(newText);
  const ops = myersDiff(
    oldUnits.map((u) => u.key),
    newUnits.map((u) => u.key),
  );

  return buildRows(oldUnits, newUnits, ops);
}

const lines = (count: number, prefix = "line") =>
  Array.from({ length: count }, (_, i) => `${prefix} ${i + 1}`);

/** "5 rows" for shown rows and "hidden 24" for a collapsed run. */
const shape = (segments: Segment[]) =>
  segments.map((s) =>
    s.type === "rows" ? `${s.rows.length} rows` : `hidden ${s.rows.length}`,
  );

describe("buildRows", () => {
  it("gives a removed row, an added row and plain rows with their line numbers", () => {
    const rows = rowsFor("a\nb\nc\n", "a\nB\nc\n");

    expect(
      rows.map((r) => [r.kind, r.text, r.oldLine ?? null, r.newLine ?? null]),
    ).toEqual([
      ["equal", "a", 1, 1],
      ["removed", "b", 2, null],
      ["added", "B", null, 2],
      ["equal", "c", 3, 3],
    ]);
  });

  it("marks only the first row of each block of changes", () => {
    const rows = rowsFor("a\nb\nc\nd\ne\n", "a\nB\nC\nd\nE\n");

    expect(rows.filter((r) => r.startsRun).map((r) => r.text)).toEqual([
      "b",
      "e",
    ]);
  });

  it("counts a changed line, red above green, as one block", () => {
    const rows = rowsFor("a\nb\nc\n", "a\nB\nc\n");

    expect(rows.filter((r) => r.startsRun)).toHaveLength(1);
    expect(rows.find((r) => r.startsRun)?.kind).toBe("removed");
  });

  it("marks nothing when the files match", () => {
    const rows = rowsFor("a\nb\n", "a\nb\n");

    expect(rows.every((r) => r.kind === "equal")).toBe(true);
    expect(rows.some((r) => r.startsRun)).toBe(false);
  });

  it("shows the new file's text for an unchanged line", () => {
    const rows = rowsFor("same  \n", "same\n");

    expect(rows).toHaveLength(1);
    expect(rows[0].text).toBe("same");
  });
});

describe("collapseRows", () => {
  it("folds 30 unchanged lines between two changes into one run, keeping 3 on each side", () => {
    const middle = lines(30).join("\n");
    const rows = rowsFor(`old top\n${middle}\nold end\n`, `new top\n${middle}\nnew end\n`);

    // 2 changed rows + 3 kept, 24 hidden, 3 kept + 2 changed rows.
    expect(shape(collapseRows(rows))).toEqual(["5 rows", "hidden 24", "5 rows"]);
  });

  it("leaves a run of 8 unchanged lines alone and folds a run of 9", () => {
    const eight = lines(8).join("\n");
    const nine = lines(9).join("\n");

    expect(
      shape(collapseRows(rowsFor(`a\n${eight}\nb\n`, `A\n${eight}\nB\n`))),
    ).toEqual(["12 rows"]);
    expect(
      shape(collapseRows(rowsFor(`a\n${nine}\nb\n`, `A\n${nine}\nB\n`))),
    ).toEqual(["5 rows", "hidden 3", "5 rows"]);
  });

  it("keeps 3 lines before the first change and after the last one", () => {
    const top = lines(20, "top").join("\n");
    const end = lines(20, "end").join("\n");
    const rows = rowsFor(`${top}\nold\n${end}\n`, `${top}\nnew\n${end}\n`);

    expect(shape(collapseRows(rows))).toEqual([
      "hidden 17",
      "8 rows",
      "hidden 17",
    ]);
  });

  it("folds nothing when the files match", () => {
    const same = lines(50).join("\n");

    expect(shape(collapseRows(rowsFor(same, same)))).toEqual(["50 rows"]);
  });

  it("returns nothing for two empty files", () => {
    expect(collapseRows(rowsFor("", ""))).toEqual([]);
  });
});

describe("buildRows word marks", () => {
  /** The marked pieces of each changed row, as "kind: piece, piece". */
  const marks = (oldText: string, newText: string) =>
    rowsFor(oldText, newText)
      .filter((r) => r.kind !== "equal")
      .map(
        (r) =>
          `${r.kind}: ${(r.marks ?? []).map((m) => r.text.slice(m.start, m.end)).join(", ")}`,
      );

  it("marks the changed words of a changed line, old and new", () => {
    expect(
      marks(
        "CS301 Mon 9 Dec\nExam on Monday 9am\nend\n",
        "CS301 Mon 9 Dec\nExam on Tuesday 9am\nend\n",
      ),
    ).toEqual(["removed: Monday", "added: Tuesday"]);
  });

  it("gives a removed line with no added partner no marks", () => {
    const rows = rowsFor("a b\nc d\ne f\n", "a b\ne f\n");

    expect(rows.find((r) => r.kind === "removed")?.marks).toBeUndefined();
  });

  it("gives an added line with no removed partner no marks", () => {
    const rows = rowsFor("a b\ne f\n", "a b\nc d\ne f\n");

    expect(rows.find((r) => r.kind === "added")?.marks).toBeUndefined();
  });

  it("pairs the lines of a changed block by position", () => {
    expect(
      marks(
        "top\nRoom 12 Mon\nRoom 14 Tue\nRoom 16 Wed\nend\n",
        "top\nRoom 12 Fri\nRoom 15 Tue\nend\n",
      ),
    ).toEqual(["removed: Mon", "removed: 14", "removed: ", "added: Fri", "added: 15"]);
  });

  it("gives unchanged rows no marks", () => {
    const rows = rowsFor("a b\nc d\n", "a b\nc x\n");

    expect(rows[0].marks).toBeUndefined();
  });

  it("leaves a pair with no word in common unmarked", () => {
    expect(marks("top\nMonday\n", "top\nHoliday\n")).toEqual([
      "removed: ",
      "added: ",
    ]);
  });
});

describe("splitByMarks", () => {
  it("returns the whole text as one plain piece when nothing is marked", () => {
    expect(splitByMarks("Exam on Monday")).toEqual([
      { text: "Exam on Monday", marked: false },
    ]);
    expect(splitByMarks("")).toEqual([{ text: "", marked: false }]);
  });

  it("cuts the text at the edges of each mark", () => {
    expect(
      splitByMarks("Exam on Monday 9am", [{ start: 8, end: 14 }]),
    ).toEqual([
      { text: "Exam on ", marked: false },
      { text: "Monday", marked: true },
      { text: " 9am", marked: false },
    ]);
  });

  it("handles marks at the start and the end, and two in a row", () => {
    expect(
      splitByMarks("Mon 9 Dec", [
        { start: 0, end: 3 },
        { start: 4, end: 5 },
        { start: 6, end: 9 },
      ]),
    ).toEqual([
      { text: "Mon", marked: true },
      { text: " ", marked: false },
      { text: "9", marked: true },
      { text: " ", marked: false },
      { text: "Dec", marked: true },
    ]);
  });

  it("keeps every character of the text", () => {
    const text = "CS301  Mon 9 Dec   Room 12";
    const pieces = splitByMarks(text, [
      { start: 7, end: 12 },
      { start: 24, end: 26 },
    ]);

    expect(pieces.map((p) => p.text).join("")).toBe(text);
  });
});

describe("buildRows on the text date sheet sample", () => {
  const sample = (name: string) =>
    readFileSync(
      fileURLToPath(new URL(`../../public/samples/${name}`, import.meta.url)),
      "utf8",
    );
  const rows = rowsFor(sample("datesheet-old.txt"), sample("datesheet-new.txt"));
  /** The marked words of each changed row, as "-" or "+" and the words. */
  const marked = rows
    .filter((row) => row.kind !== "equal")
    .map(
      (row) =>
        `${row.kind === "added" ? "+" : "-"} ${splitByMarks(row.text, row.marks)
          .filter((piece) => piece.marked)
          .map((piece) => piece.text)
          .join(" | ")}`,
    );

  it("marks only the words that changed inside each changed line", () => {
    expect(marked).toEqual([
      "- Issued 1",
      "+ Revised 9",
      "- Tue 12",
      "+ Thu 28",
      "- Mon 18",
      "+ Wed 27",
      "- A",
      "+ C",
      "- ",
      "- Fri 22",
      "+ Thu 28",
      "+ ",
    ]);
  });
});
