import { describe, expect, it } from "vitest";

import { groupIntoLines, type PlacedItem } from "../../src/adapters/pdf";

function item(
  str: string,
  x: number,
  y: number,
  width = 40,
  height = 12,
): PlacedItem {
  return { str, x, y, width, height };
}

describe("groupIntoLines", () => {
  it("puts three items with the same y on one line, left to right", () => {
    const lines = groupIntoLines([
      item("Hall A", 300, 100),
      item("CS-101", 10, 100),
      item("Programming", 100, 100, 120),
    ]);

    expect(lines).toHaveLength(1);
    expect(lines[0].text).toBe("CS-101 Programming Hall A");
    expect(lines[0]).toMatchObject({ x: 10, y: 100, width: 330, height: 12 });
  });

  it("makes separate lines for items at different y, top to bottom", () => {
    const lines = groupIntoLines([
      item("third", 10, 140),
      item("first", 10, 100),
      item("second", 10, 120),
    ]);

    expect(lines.map((l) => l.text)).toEqual(["first", "second", "third"]);
  });

  it("joins items whose centres are within half an item height", () => {
    // Centres at 106 and 111: 5 apart, under half of 12.
    const lines = groupIntoLines([item("a", 10, 100), item("b", 60, 105)]);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ y: 100, height: 17 });
  });

  it("splits items whose centres are more than half an item height apart", () => {
    // Centres at 106 and 113: 7 apart, over half of 12.
    expect(
      groupIntoLines([item("a", 10, 100), item("b", 60, 107)]),
    ).toHaveLength(2);
  });

  it("collapses runs of spaces in the key and keeps them in the text", () => {
    const [line] = groupIntoLines([
      item("Room  204", 10, 100),
      item(" ", 60, 100),
    ]);

    expect(line.text).toBe("Room  204");
    expect(line.key).toBe("Room 204");
  });

  it("skips lines with nothing but spaces", () => {
    expect(groupIntoLines([item("   ", 10, 100), item("", 10, 140)])).toEqual(
      [],
    );
  });

  it("returns no lines for no items", () => {
    expect(groupIntoLines([])).toEqual([]);
  });
});
