import { it, expect } from "vitest";
import {
  fitCell,
  pathWindow,
  visibleIndices,
} from "../../src/explain/explorer";

it("fits both axes with space for the path marker at either corner", () => {
  expect(fitCell(6500, 6500, 1048, 698)).toBe(0.1);
  expect(fitCell(1000, 50, 548, 348)).toBe(0.5);
  expect(fitCell(0, 300, 548, 348)).toBe(1);
  expect(fitCell(8, 8, 1048, 698)).toBe(44);
  expect(fitCell(0, 0, 0, 0)).toBeGreaterThan(0);
});

it("spaces dense labels without losing either end of the overview", () => {
  const indices = visibleIndices(6500, -24, 633, 0.09, 40);

  expect(indices[0]).toBe(0);
  expect(indices[1]).toBe(499);
  expect(indices.at(-1)).toBe(6499);
  expect(indices.length).toBeLessThan(18);
  expect(indices.every((i, n) => !n || i - indices[n - 1] >= 445)).toBe(true);
  expect(visibleIndices(1, 0, 200, 2, 40)).toEqual([0]);
});

it("includes partial cells but excludes space beyond the grid", () => {
  expect(visibleIndices(5, -20, 100, 32)).toEqual([0, 1, 2]);
  expect(visibleIndices(6500, 6498.5 * 40, 500, 40)).toEqual([6498, 6499]);
  expect(visibleIndices(0, 0, 500, 40)).toEqual([]);
});
it("keeps just the visible route and its crossing edges", () => {
  const points = Array.from({ length: 6501 }, (_, i) => ({ x: i, y: i }));
  expect(pathWindow(points, 300, 301, 305, 309)).toEqual({
    start: 300,
    points: points.slice(300, 307),
  });
  expect(pathWindow(points, 300, 40, 310, 50).points).toEqual([]);
  expect(pathWindow(points, 6499, 6499, 6520, 6520).points).toEqual(
    points.slice(-3),
  );
});
