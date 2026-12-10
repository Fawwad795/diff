import { myersDiff } from "@diff/engine";
import { describe, expect, it } from "vitest";

import { splitLines } from "../../src/adapters/text";
import { buildRows, collapseRows, Segment } from "../../src/viewer/textRows";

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
