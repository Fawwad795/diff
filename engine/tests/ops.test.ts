import { describe, expect, it } from "vitest";

import { applyOps, DiffTooLargeError, editCount } from "../src/index.ts";
import type { Op } from "../src/index.ts";

describe("editCount", () => {
  it("counts delete and insert steps, not equal ones", () => {
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "insert", b: 1 },
      { kind: "equal", a: 2, b: 2 },
      { kind: "equal", a: 3, b: 3 },
    ];

    expect(editCount(ops)).toBe(2);
  });

  it("is 0 for no ops", () => {
    expect(editCount([])).toBe(0);
  });
});

describe("applyOps", () => {
  it("rebuilds the new array from the old one and the ops", () => {
    const ops: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "insert", b: 1 },
    ];

    expect(applyOps(["a", "b"], ["a", "c"], ops)).toEqual(["a", "c"]);
  });

  it("copies equal steps from the old array, so wrong ops show up", () => {
    const wrong: Op[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "equal", a: 1, b: 1 },
    ];

    expect(applyOps(["a", "b"], ["a", "c"], wrong)).toEqual(["a", "b"]);
  });

  it("returns an empty array for two empty inputs", () => {
    expect(applyOps([], [], [])).toEqual([]);
  });
});

describe("DiffTooLargeError", () => {
  it("is an Error with its own name", () => {
    const error = new DiffTooLargeError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DiffTooLargeError);
    expect(error.name).toBe("DiffTooLargeError");
  });
});
