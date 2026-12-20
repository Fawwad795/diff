import type { Op } from "@diff/engine";
import type { PdfUnit } from "../../src/adapters/pdf";

import { describe, expect, it } from "vitest";

import { placeBands, planPage, type Segment } from "../../src/viewer/pdfStitch";

const PAGE = 800;

/** A line 10 units high starting at `y`, on `page`. */
const line = (key: string, page: number, y: number): PdfUnit => ({
  key,
  text: key,
  anchor: { page, x: 50, y, width: 400, height: 10 },
});

const height = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + s.toY - s.fromY, 0);

describe("planPage", () => {
  it("returns one new segment over the whole page when nothing is removed", () => {
    const units = [line("a", 1, 100), line("b", 1, 120)];
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "equal", a: 1, b: 1 },
    ];

    expect(planPage(1, PAGE, ops, units, units)).toEqual([
      { kind: "new", fromY: 0, toY: PAGE },
    ]);
  });

  it("stitches a removed run in the middle as new, old, new", () => {
    // Old: a b X c, new: a b c. X is removed between b and c.
    const oldUnits = [
      line("a", 1, 100),
      line("b", 1, 120),
      line("X", 1, 140),
      line("c", 1, 160),
    ];
    const newUnits = [line("a", 1, 100), line("b", 1, 120), line("c", 1, 140)];
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "equal", a: 1, b: 1 },
      { kind: "delete", a: 2 },
      { kind: "equal", a: 3, b: 2 },
    ];
    const plan = planPage(1, PAGE, ops, oldUnits, newUnits);

    expect(plan).toEqual([
      // Cut in the middle of the gap between b (ends at 130) and c (starts at 140).
      { kind: "new", fromY: 0, toY: 135 },
      // From the middle of the gap above X to the middle of the gap below it.
      { kind: "old", page: 1, fromY: 135, toY: 155 },
      { kind: "new", fromY: 135, toY: PAGE },
    ]);
    expect(height(plan)).toBe(PAGE + 20);
  });

  it("opens the page with the run when the line before it is on the previous page", () => {
    const oldUnits = [line("a", 1, 700), line("X", 2, 100), line("c", 2, 120)];
    const newUnits = [line("a", 1, 700), line("c", 2, 100)];
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "equal", a: 2, b: 1 },
    ];

    expect(planPage(1, PAGE, ops, oldUnits, newUnits)).toEqual([
      { kind: "new", fromY: 0, toY: PAGE },
    ]);
    expect(planPage(2, PAGE, ops, oldUnits, newUnits)).toEqual([
      // X has no line above it on its old page, so the band starts a quarter line up.
      { kind: "old", page: 2, fromY: 97.5, toY: 115 },
      { kind: "new", fromY: 0, toY: PAGE },
    ]);
  });

  it("gives one band per old page when a run crosses an old page break", () => {
    const oldUnits = [
      line("a", 1, 100),
      line("X", 1, 780),
      line("Y", 2, 50),
      line("c", 2, 70),
    ];
    const newUnits = [line("a", 1, 100), line("c", 1, 120)];
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "delete", a: 2 },
      { kind: "equal", a: 3, b: 1 },
    ];
    const plan = planPage(1, PAGE, ops, oldUnits, newUnits);

    expect(plan.map((s) => s.kind)).toEqual(["new", "old", "old", "new"]);
    expect(plan[1]).toMatchObject({ page: 1, fromY: 445, toY: 792.5 });
    expect(plan[2]).toMatchObject({ page: 2, fromY: 47.5, toY: 65 });
  });

  it("puts a run removed at the very end just below the last line", () => {
    const oldUnits = [line("a", 1, 100), line("X", 1, 120)];
    const newUnits = [line("a", 1, 100)];
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
    ];

    expect(planPage(1, PAGE, ops, oldUnits, newUnits)).toEqual([
      { kind: "new", fromY: 0, toY: 112.5 },
      { kind: "old", page: 1, fromY: 115, toY: 132.5 },
      { kind: "new", fromY: 112.5, toY: PAGE },
    ]);
  });
});

describe("placeBands", () => {
  // Old: a X c, new: a Y c Z. X is replaced by Y, and Z is added at the end.
  const oldUnits = [line("a", 1, 100), line("X", 1, 120), line("c", 1, 140)];
  const newUnits = [
    line("a", 1, 100),
    line("Y", 1, 120),
    line("c", 1, 140),
    line("Z", 1, 160),
  ];
  const ops: Op[] = [
    { kind: "equal", a: 0, b: 0 },
    { kind: "delete", a: 1 },
    { kind: "insert", b: 1 },
    { kind: "equal", a: 2, b: 2 },
    { kind: "insert", b: 3 },
  ];

  it("puts the removed line directly above the line that replaced it", () => {
    const plan = planPage(1, PAGE, ops, oldUnits, newUnits);
    const bands = placeBands(1, plan, ops, oldUnits, newUnits);

    // The red band is cut at 115 and is 20 high, so Y moves from 120 to 140.
    expect(plan[1]).toEqual({ kind: "old", page: 1, fromY: 115, toY: 135 });
    expect(bands).toEqual([
      { text: "X", top: 120, height: 10, kind: "removed", first: true },
      { text: "Y", top: 140, height: 10, kind: "added", first: true },
      { text: "Z", top: 180, height: 10, kind: "added", first: true },
    ]);
  });

  it("leaves the bands where they are when nothing is removed", () => {
    const insertOnly: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "insert", b: 1 },
    ];
    const units = [line("a", 1, 100), line("b", 1, 120)];
    const plan = planPage(1, PAGE, insertOnly, [units[0]], units);

    expect(placeBands(1, plan, insertOnly, [units[0]], units)).toEqual([
      { text: "b", top: 120, height: 10, kind: "added", first: true },
    ]);
  });
});
