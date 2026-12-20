import type { Step } from "@diff/engine";

import { myersDiff, myersSteps, recordSearch } from "@diff/engine";
import { describe, expect, it } from "vitest";

import { caption, PRESETS, replay } from "../../src/explain/replay";

const letters = (word: string) => word.split("");

function run(from: string, to: string) {
  const a = letters(from);
  const b = letters(to);
  const steps = myersSteps(a, b);

  return { a, b, steps, last: replay(steps, steps.length) };
}

describe("PRESETS", () => {
  it("offers the two worked examples, the 8-letter one first", () => {
    expect(PRESETS.map((p) => [p.a.join(""), p.b.join("")])).toEqual([
      ["ABCDEFGH", "ABDEFXGH"],
      ["ABCABBA", "CBABAC"],
    ]);
  });
});

describe("replay", () => {
  it("ends ABCABBA vs CBABAC with 5 edits and 21 comparisons", () => {
    const { last } = run("ABCABBA", "CBABAC");

    expect(last.edits).toBe(5);
    expect(last.comparisons).toBe(21);
    expect(last.finished).toBe(true);
  });

  it("ends ABCDEFGH vs ABDEFXGH with 2 edits and 11 comparisons", () => {
    const { last } = run("ABCDEFGH", "ABDEFXGH");

    expect(last.edits).toBe(2);
    expect(last.comparisons).toBe(11);
    expect(last.finished).toBe(true);
  });

  it("shows nothing before the first step", () => {
    const { steps } = run("ABCABBA", "CBABAC");
    const start = replay(steps, 0);

    expect(start.d).toBeNull();
    expect(start.point).toBeNull();
    expect(start.cells.size).toBe(0);
    expect(start.comparisons).toBe(0);
    expect(start.segments).toEqual([]);
    expect(start.frontier).toEqual([]);
    expect(start.edits).toBeNull();
    expect(start.finished).toBe(false);
  });

  it("gives the same picture for a step whether reached forward or backward", () => {
    const { steps } = run("ABCABBA", "CBABAC");
    const forward = steps.map((_, i) => replay(steps, i + 1));
    const backward = steps.map((_, i) => replay(steps, steps.length - i));

    expect(backward.reverse()).toEqual(forward);
  });

  it("shades a compared cell as same or different and leaves the rest out", () => {
    const { steps } = run("AB", "AC");
    // round 0, start move, compare A/A, compare B/C
    const picture = replay(steps, 4);

    expect([...picture.cells]).toEqual([
      ["0,0", true],
      ["1,1", false],
    ]);
    expect(picture.comparisons).toBe(2);
  });

  it("counts a cell compared twice as two comparisons but one cell", () => {
    const { last } = run("ABCABBA", "CBABAC");

    expect(last.cells.size).toBeLessThanOrEqual(last.comparisons);
    expect(last.cells.size).toBeLessThanOrEqual(42);
  });

  it("puts the ring on the point the path has reached", () => {
    const { steps } = run("AB", "AC");

    expect(replay(steps, 2).point).toEqual({ x: 0, y: 0 }); // start
    expect(replay(steps, 3).point).toEqual({ x: 1, y: 1 }); // A matched
    expect(replay(steps, 4).point).toEqual({ x: 1, y: 1 }); // B/C differ
  });

  it("draws one segment per edit and per matched item, tagged with its round", () => {
    const { steps } = run("AB", "AC");
    const done = steps.findIndex((s) => s.t === "done");
    const picture = replay(steps, done + 1);

    expect(picture.segments).toContainEqual({
      from: { x: 0, y: 0 },
      to: { x: 1, y: 1 },
      d: 0,
    });
    expect(picture.segments.filter((s) => s.d === 0)).toHaveLength(1);
    expect(picture.d).toBe(2);
  });

  it("leaves out segments that end off the grid", () => {
    const { steps, a, b, last } = run("A", "B");

    expect(steps.some((s) => s.t === "save" && s.off)).toBe(true);
    for (const s of last.segments) {
      expect(s.to.x).toBeLessThanOrEqual(a.length);
      expect(s.to.y).toBeLessThanOrEqual(b.length);
    }
  });

  it("keeps the furthest x saved on each diagonal, lowest diagonal first", () => {
    const { steps } = run("A", "B");
    const round1 = steps.findIndex((s) => s.t === "round" && s.d === 2);

    expect(replay(steps, round1).frontier).toEqual([
      { k: -1, x: 0 },
      { k: 0, x: 0 },
      { k: 1, x: 1 },
    ]);
  });

  it("names the current diagonal while a round works on it", () => {
    const { steps } = run("A", "B");
    const move = steps.findIndex((s) => s.t === "move" && s.k === 1);

    expect(replay(steps, move + 1).k).toBe(1);
    expect(replay(steps, 1).k).toBeNull(); // a round step has no diagonal yet
  });

  it("walks the trace back from the bottom-right corner to the top-left", () => {
    const { a, b, steps, last } = run("ABCABBA", "CBABAC");
    const done = steps.findIndex((s) => s.t === "done");

    expect(replay(steps, done + 1).point).toEqual({
      x: a.length,
      y: b.length,
    });
    expect(replay(steps, done + 1).backSegments).toEqual([]);
    expect(last.point).toEqual({ x: 0, y: 0 });
    expect(last.backSegments).toHaveLength(myersDiff(a, b).length);
  });

  it("lists the resulting ops in document order once the trace back ends", () => {
    const { a, b, steps, last } = run("ABCABBA", "CBABAC");

    expect(last.ops).toEqual(myersDiff(a, b));
    expect(replay(steps, steps.length - 1).ops).toBeNull();
    expect(replay(steps, steps.length - 1).finished).toBe(false);
  });

  it("handles two empty inputs", () => {
    const steps = myersSteps([], []);
    const last = replay(steps, steps.length);

    expect(last.edits).toBe(0);
    expect(last.comparisons).toBe(0);
    expect(last.ops).toEqual([]);
    expect(last.finished).toBe(true);
  });

  it("clamps a count outside the steps", () => {
    const { steps, last } = run("AB", "AC");

    expect(replay(steps, 999)).toEqual(last);
    expect(replay(steps, -3)).toEqual(replay(steps, 0));
  });
});

describe("caption", () => {
  const a = letters("ABCABBA");
  const b = letters("CBABAC");
  const steps = myersSteps(a, b);
  const first = <T extends Step["t"]>(
    t: T,
    test: (s: Extract<Step, { t: T }>) => boolean = () => true,
  ) => {
    const step = steps.find(
      (s): s is Extract<Step, { t: T }> => s.t === t && test(s as never),
    );

    if (!step) throw new Error(`no ${t} step`);

    return caption(step, a, b);
  };

  it("writes one sentence for every step", () => {
    for (const step of steps) {
      const text = caption(step, a, b);

      expect(text).toMatch(/^[A-Z“].*\.$/);
      expect(text.slice(0, -1)).not.toMatch(/[.!?] /);
    }
  });

  it("says what a round looks for", () => {
    expect(first("round", (s) => s.d === 0)).toBe(
      "Round 0: see how far the two texts match with no edits at all.",
    );
    expect(first("round", (s) => s.d === 1)).toBe(
      "Round 1: find the furthest point each diagonal can reach with 1 edit.",
    );
    expect(first("round", (s) => s.d === 3)).toBe(
      "Round 3: find the furthest point each diagonal can reach with 3 edits.",
    );
  });

  it("names the item a move deletes or inserts", () => {
    expect(first("move", (s) => s.dir === "start")).toBe(
      "Start at the top-left corner, before the first item of either text.",
    );
    // Round 1, diagonal -1: down from (0, 0), inserting b[0].
    expect(first("move", (s) => s.d === 1 && s.k === -1)).toBe(
      "Diagonal -1 is the lowest this round, so the only way onto it is a step down, which inserts “C”.",
    );
    // Round 1, diagonal 1: right from (0, 0), deleting a[0].
    expect(first("move", (s) => s.d === 1 && s.k === 1)).toBe(
      "Diagonal 1 is the highest this round, so the only way onto it is a step right, which deletes “A”.",
    );
  });

  it("explains the choice when a move could go either way", () => {
    const right = first("move", (s) => s.dir === "right" && s.down !== null);
    const down = first("move", (s) => s.dir === "down" && s.right !== null);

    expect(right).toMatch(
      /^Diagonal -?\d+: step right, deleting “.”, because that reaches x = \d+ and stepping down only reaches x = \d+\.$/,
    );
    expect(down).toMatch(
      /^Diagonal -?\d+: step down, inserting “.”, because that reaches x = \d+, at least as far as stepping right \(x = \d+\)\.$/,
    );
  });

  it("says whether two items match", () => {
    expect(first("compare", (s) => s.same)).toMatch(
      /^“(.)” matches “\1”, so the path slides along the diagonal for free\.$/,
    );
    expect(first("compare", (s) => !s.same)).toBe(
      "“A” and “C” differ, so the path stops here.",
    );
  });

  it("says what is saved, and when a diagonal has left the grid", () => {
    expect(first("save", (s) => !s.off)).toBe(
      "Save x = 0 as the furthest point on diagonal 0.",
    );
    expect(first("save", (s) => s.off)).toMatch(
      /^Diagonal -?\d+ has left the grid, so x = \d+ is saved without comparing anything\.$/,
    );
  });

  it("reports the edit count when done", () => {
    expect(first("done")).toBe(
      "The path reached the bottom-right corner, so the shortest edit script has 5 edits.",
    );
    expect(caption({ t: "done", d: 1 }, a, b)).toBe(
      "The path reached the bottom-right corner, so the shortest edit script has 1 edit.",
    );
  });

  it("describes each op of the walk back", () => {
    expect(
      caption({ t: "back", op: { kind: "equal", a: 0, b: 2 } }, a, b),
    ).toBe("Walking back: “A” is in both texts, so it is kept.");
    expect(caption({ t: "back", op: { kind: "delete", a: 1 } }, a, b)).toBe(
      "Walking back: “B” is deleted from the old text.",
    );
    expect(caption({ t: "back", op: { kind: "insert", b: 0 } }, a, b)).toBe(
      "Walking back: “C” is inserted from the new text.",
    );
  });

  it("shortens a long line", () => {
    const long = "x".repeat(80);
    const text = caption(
      { t: "back", op: { kind: "delete", a: 0 } },
      [long],
      [],
    );

    expect(text).toBe(
      `Walking back: “${"x".repeat(29)}…” is deleted from the old text.`,
    );
  });
});

describe("Full document search", () => {
  it("records comparisons through the last line and agrees with the edit script", () => {
    const a = Array.from({ length: 300 }, (_, i) => String(i));
    const b = [...a];
    b[122] = "middle";
    b[299] = "end";
    const stats = { comparisons: 0 };
    const ops = myersDiff(a, b, undefined, stats);
    const steps = recordSearch(a, b)!;
    const final = replay(steps, steps.length);
    expect(final.ops).toEqual(ops);
    expect(final.edits).toBe(4);
    expect(final.comparisons).toBe(stats.comparisons);
  });
  it("returns no partial trace when over budget", () => {
    expect(recordSearch(Array(400).fill("A"), Array(400).fill("B"))).toBeNull();
    expect(recordSearch(["A"], ["A"], 2)).toBeNull();
  });
});
