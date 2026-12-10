import { describe, expect, it } from "vitest";

import { loadText, splitLines } from "../../src/adapters/text";

describe("splitLines", () => {
  it("returns one unit per line, numbered from 1", () => {
    const units = splitLines("one\ntwo\nthree");

    expect(units.map((u) => u.text)).toEqual(["one", "two", "three"]);
    expect(units.map((u) => u.anchor.line)).toEqual([1, 2, 3]);
  });

  it("removes a trailing carriage return and drops the last empty line", () => {
    expect(splitLines("a\r\nb\n").map((u) => u.key)).toEqual(["a", "b"]);
  });

  it("keeps empty lines inside the file", () => {
    expect(splitLines("a\n\nb\n").map((u) => u.key)).toEqual(["a", "", "b"]);
  });

  it("keeps a last line that has no newline after it", () => {
    expect(splitLines("a\nb").map((u) => u.key)).toEqual(["a", "b"]);
  });

  it("returns nothing for an empty file", () => {
    expect(splitLines("")).toEqual([]);
  });

  it("ignores trailing spaces in the key but keeps them in the text", () => {
    const [unit] = splitLines("CS-101  Mon \t\n");

    expect(unit.key).toBe("CS-101  Mon");
    expect(unit.text).toBe("CS-101  Mon \t");
  });

  it("keeps leading spaces in the key", () => {
    expect(splitLines("  indented")[0].key).toBe("  indented");
  });
});

describe("loadText", () => {
  it("reads a file containing a\r\nb\n as two units with keys a and b", async () => {
    const units = await loadText(new Blob(["a\r\nb\n"]));

    expect(units).toHaveLength(2);
    expect(units.map((u) => u.key)).toEqual(["a", "b"]);
  });
});
