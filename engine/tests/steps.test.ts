import { describe, expect, it } from "vitest";

import type { Op, Step } from "../src/index.ts";

import {
  editCount,
  MAX_STEP_UNITS,
  myersDiff,
  myersSteps,
} from "../src/index.ts";

const letters = (word: string) => word.split("");
const stepsFor = (from: string, to: string) =>
  myersSteps(letters(from), letters(to));

/** The steps of one kind, typed as that kind. */
function only<T extends Step["t"]>(steps: Step[], t: T) {
  return steps.filter((s): s is Extract<Step, { t: T }> => s.t === t);
}

/** The ops of the back steps, put in forward order. */
function backOps(steps: Step[]): Op[] {
  return only(steps, "back")
    .map((s) => s.op)
    .reverse();
}

describe("myersSteps", () => {
  it("finishes ABCABBA vs CBABAC in round 5 after 21 comparisons", () => {
    const steps = stepsFor("ABCABBA", "CBABAC");

    expect(only(steps, "done")).toEqual([{ t: "done", d: 5 }]);
    expect(only(steps, "compare")).toHaveLength(21);
  });

  it("finishes ABCDEFGH vs ABDEFXGH in round 2 after 11 comparisons", () => {
    const steps = stepsFor("ABCDEFGH", "ABDEFXGH");

    expect(only(steps, "done")).toEqual([{ t: "done", d: 2 }]);
    expect(only(steps, "compare")).toHaveLength(11);
  });

  it.each([
    ["ABCABBA", "CBABAC"],
    ["ABCDEFGH", "ABDEFXGH"],
    ["", ""],
    ["", "AB"],
    ["AB", ""],
    ["ABC", "ABC"],
    ["ABC", "XYZ"],
    ["AAAAB", "BAAAA"],
  ])("traces back to the ops myersDiff returns for %j vs %j", (from, to) => {
    const a = letters(from);
    const b = letters(to);

    expect(backOps(myersSteps(a, b))).toEqual(myersDiff(a, b));
  });

  it("lists every step of A vs B in order", () => {
    expect(stepsFor("A", "B")).toEqual([
      { t: "round", d: 0 },
      {
        t: "move",
        d: 0,
        k: 0,
        dir: "start",
        from: { x: 0, y: 0 },
        to: { x: 0, y: 0 },
        right: null,
        down: null,
      },
      { t: "compare", d: 0, k: 0, x: 0, y: 0, same: false },
      { t: "save", d: 0, k: 0, x: 0, y: 0, off: false },

      { t: "round", d: 1 },
      // Diagonal -1 is the lowest of round 1, so the only way in is down.
      {
        t: "move",
        d: 1,
        k: -1,
        dir: "down",
        from: { x: 0, y: 0 },
        to: { x: 0, y: 1 },
        right: null,
        down: 0,
      },
      { t: "save", d: 1, k: -1, x: 0, y: 1, off: false },
      // Diagonal 1 is the highest, so the only way in is right.
      {
        t: "move",
        d: 1,
        k: 1,
        dir: "right",
        from: { x: 0, y: 0 },
        to: { x: 1, y: 0 },
        right: 1,
        down: null,
      },
      { t: "save", d: 1, k: 1, x: 1, y: 0, off: false },

      { t: "round", d: 2 },
      // Diagonal -2 runs below the one-row grid.
      {
        t: "move",
        d: 2,
        k: -2,
        dir: "down",
        from: { x: 0, y: 1 },
        to: { x: 0, y: 2 },
        right: null,
        down: 0,
      },
      { t: "save", d: 2, k: -2, x: 0, y: 2, off: true },
      // Both ways reach x = 1. Diagonal 1 is further along than diagonal -1,
      // so the rule comes down from it.
      {
        t: "move",
        d: 2,
        k: 0,
        dir: "down",
        from: { x: 1, y: 0 },
        to: { x: 1, y: 1 },
        right: 1,
        down: 1,
      },
      { t: "save", d: 2, k: 0, x: 1, y: 1, off: false },
      { t: "done", d: 2 },

      { t: "back", op: { kind: "insert", b: 0 } },
      { t: "back", op: { kind: "delete", a: 0 } },
    ]);
  });

  it("starts every round with a round step, counting up from 0", () => {
    const rounds = only(stepsFor("ABCABBA", "CBABAC"), "round");

    expect(rounds.map((s) => s.d)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("slides along equal items with one compare each, then one that differs", () => {
    const compares = only(stepsFor("ABX", "ABY"), "compare").filter(
      (s) => s.d === 0,
    );

    expect(compares.map((s) => [s.x, s.y, s.same])).toEqual([
      [0, 0, true],
      [1, 1, true],
      [2, 2, false],
    ]);
  });

  it("reports what a[x] === b[y] gives in every compare", () => {
    const a = letters("ABCABBA");
    const b = letters("CBABAC");

    for (const s of only(myersSteps(a, b), "compare")) {
      expect(s.same).toBe(a[s.x] === b[s.y]);
    }
  });

  it("saves one point per move, on the move's diagonal", () => {
    const steps = stepsFor("ABCABBA", "CBABAC");
    const moves = only(steps, "move");
    const saves = only(steps, "save");

    expect(saves.map((s) => [s.d, s.k])).toEqual(moves.map((s) => [s.d, s.k]));
    for (const s of saves) expect(s.x - s.y).toBe(s.k);
  });

  it("marks a save off the grid exactly when x or y is past the end", () => {
    const a = letters("ABCABBA");
    const b = letters("CBABAC");
    const saves = only(myersSteps(a, b), "save");

    for (const s of saves) {
      expect(s.off).toBe(s.x > a.length || s.y > b.length);
    }
    expect(saves.some((s) => s.off)).toBe(true);
  });

  it("emits no compare for a diagonal that has left the grid", () => {
    const steps = stepsFor("ABCABBA", "CBABAC");

    steps.forEach((step, i) => {
      if (step.t === "save" && step.off) {
        expect(steps[i - 1].t).toBe("move");
      }
    });
  });

  it("puts done after the last save and before the first back", () => {
    const kinds = stepsFor("ABCABBA", "CBABAC").map((s) => s.t);
    const done = kinds.indexOf("done");

    expect(kinds[done - 1]).toBe("save");
    expect(kinds.slice(done + 1).every((t) => t === "back")).toBe(true);
    expect(kinds.slice(0, done)).not.toContain("back");
  });

  it("reports the same edit count as myersDiff in the done step", () => {
    const a = letters("AAAAB");
    const b = letters("BAAAA");

    expect(only(myersSteps(a, b), "done")[0].d).toBe(
      editCount(myersDiff(a, b)),
    );
  });

  it("accepts 40 units on each side", () => {
    const a = Array.from({ length: 40 }, (_, i) => `old ${i}`);
    const b = Array.from({ length: 40 }, (_, i) => `new ${i}`);

    expect(MAX_STEP_UNITS).toBe(40);
    expect(only(myersSteps(a, b), "done")).toEqual([{ t: "done", d: 80 }]);
  });

  it("throws RangeError when either side has 41 units", () => {
    const long = Array.from({ length: 41 }, (_, i) => `line ${i}`);

    expect(() => myersSteps(long, ["x"])).toThrow(RangeError);
    expect(() => myersSteps(["x"], long)).toThrow(RangeError);
  });
});
