import type { Op } from "@diff/engine";
import type { PdfUnit } from "../../src/adapters/pdf";

import { describe, expect, it } from "vitest";

import { byPage, changedLines } from "../../src/viewer/pdfBands";

const unit = (page: number, y: number): PdfUnit => ({
  key: `${page}:${y}`,
  text: "",
  anchor: { page, x: 0, y, width: 100, height: 10 },
});

describe("changedLines", () => {
  const oldUnits = [unit(1, 0), unit(1, 20), unit(1, 40)];
  const newUnits = [unit(1, 0), unit(1, 20), unit(1, 40), unit(2, 0)];
  const ops: Op[] = [
    { kind: "equal", a: 0, b: 0 },
    { kind: "delete", a: 1 },
    { kind: "insert", b: 1 },
    { kind: "insert", b: 2 },
    { kind: "equal", a: 2, b: 3 },
  ];

  it("shades every inserted line and marks the first of each run", () => {
    expect(changedLines(ops, newUnits, "added")).toEqual([
      { text: "", page: 1, top: 20, height: 10, kind: "added", first: true },
      { text: "", page: 1, top: 40, height: 10, kind: "added", first: false },
    ]);
  });

  it("shades every deleted line of the old file", () => {
    expect(changedLines(ops, oldUnits, "removed")).toEqual([
      { text: "", page: 1, top: 20, height: 10, kind: "removed", first: true },
    ]);
  });

  it("starts a new run after an unchanged line", () => {
    const split: Op[] = [
      { kind: "insert", b: 0 },
      { kind: "equal", a: 0, b: 1 },
      { kind: "insert", b: 2 },
    ];

    expect(changedLines(split, newUnits, "added").map((b) => b.first)).toEqual([
      true,
      true,
    ]);
  });

  it("returns nothing when nothing changed", () => {
    expect(
      changedLines([{ kind: "equal", a: 0, b: 0 }], newUnits, "added"),
    ).toEqual([]);
  });
});

describe("byPage", () => {
  it("groups bands by their page", () => {
    const bands = changedLines(
      [
        { kind: "insert", b: 0 },
        { kind: "insert", b: 3 },
      ],
      [unit(1, 0), unit(1, 1), unit(1, 2), unit(2, 5)],
      "added",
    );
    const pages = byPage(bands);

    expect([...pages.keys()]).toEqual([1, 2]);
    expect(pages.get(2)![0].top).toBe(5);
  });
});
