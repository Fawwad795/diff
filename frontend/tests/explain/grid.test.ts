import { describe, it, expect } from "vitest";
import { myersDiff } from "@diff/engine";
import { axis, project, route, visibleRoute } from "../../src/explain/grid";

describe("Folded edit grid", () => {
  it("keeps the beginning and end and opens the middle", () => {
    const overview = axis(100, null);
    expect(overview[4]).toEqual({ start: 4, end: 96 });
    expect(project(overview, 50)).toBe(4.5);
    expect(project(overview, 100)).toBe(9);
    expect(axis(100, 46)).toContainEqual({ start: 50, end: 51 });
  });
  it("shows every step when unfolded and reaches the exact corner when folded", () => {
    const a = Array.from({ length: 2000 }, (_, i) => String(i));
    const b = [...a.slice(0, 200), "insert", ...a.slice(200)];
    const points = route(myersDiff(a, b));
    const path = visibleRoute(
      points,
      points.length - 1,
      axis(a.length, null),
      axis(b.length, null),
    );
    expect(path.length).toBeLessThan(20);
    expect(path[path.length - 1]).toEqual({ x: 2000, y: 2001 });
    expect(visibleRoute(points, 5, axis(8, null), axis(8, null))).toEqual(
      points.slice(0, 6),
    );
  });
  it("handles empty inputs", () => {
    const points = route(myersDiff([], ["one"]));
    expect(visibleRoute(points, 1, [], axis(1, null))).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ]);
  });
});
