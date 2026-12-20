// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import {
  collectChanges,
  countChanges,
  findChanges,
  isTypingTarget,
  nextIndex,
  previousIndex,
} from "../../src/viewer/navigation";

describe("countChanges", () => {
  it("counts inserts as added and deletes as removed", () => {
    expect(
      countChanges([
        { kind: "equal" },
        { kind: "delete" },
        { kind: "insert" },
        { kind: "insert" },
      ]),
    ).toEqual({ added: 2, removed: 1 });
  });
});

describe("nextIndex and previousIndex", () => {
  it("starts at the first change and wraps after the last", () => {
    expect(nextIndex(-1, 3)).toBe(0);
    expect(nextIndex(1, 3)).toBe(2);
    expect(nextIndex(2, 3)).toBe(0);
  });

  it("goes back to the last change before the first", () => {
    expect(previousIndex(-1, 3)).toBe(2);
    expect(previousIndex(0, 3)).toBe(2);
    expect(previousIndex(2, 3)).toBe(1);
  });

  it("has nowhere to go without changes", () => {
    expect(nextIndex(-1, 0)).toBe(-1);
    expect(previousIndex(-1, 0)).toBe(-1);
  });
});

describe("isTypingTarget", () => {
  it("is true for text fields and editable elements", () => {
    const editable = document.createElement("div");

    editable.setAttribute("contenteditable", "true");
    expect(isTypingTarget(document.createElement("input"))).toBe(true);
    expect(isTypingTarget(document.createElement("textarea"))).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
  });

  it("is false for the page and for buttons", () => {
    expect(isTypingTarget(document.body)).toBe(false);
    expect(isTypingTarget(document.createElement("button"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe("findChanges", () => {
  it("finds marked elements in document order", () => {
    const root = document.createElement("div");

    root.innerHTML = `
      <p>same</p>
      <p data-change="removed" id="a">old</p>
      <p data-change="added" id="b">new</p>
      <p>more</p>
      <table><tr data-change="added" id="c"><td>row</td></tr></table>`;
    expect(findChanges(root).map((el) => el.id)).toEqual(["a", "b", "c"]);
  });
});

it("exports changes in edit order with positions in the corresponding version", () => {
  expect(
    collectChanges(
      [
        { kind: "delete", a: 0 },
        { kind: "equal", a: 1, b: 0 },
        { kind: "insert", b: 1 },
      ],
      [{ text: "Old" }, { text: "Keep" }],
      [{ text: "Keep" }, { text: "New" }],
    ),
  ).toEqual([
    { kind: "delete", position: 1, text: "Old" },
    { kind: "insert", position: 2, text: "New" },
  ]);
});
