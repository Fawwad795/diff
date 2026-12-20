import type { Point } from "@diff/engine";

export const DEFAULT_CELL = 44;

// Leave room for the marker at both corners, including on a one-sided diff.
export function fitCell(
  columns: number,
  rows: number,
  width: number,
  height: number,
) {
  return Math.min(
    DEFAULT_CELL,
    Math.max(1, width - 48) / Math.max(1, columns),
    Math.max(1, height - 48) / Math.max(1, rows),
  );
}

export function visibleIndices(
  length: number,
  offset: number,
  space: number,
  cell: number,
  spacing = 0,
) {
  const start = Math.max(0, Math.floor(offset / cell));
  const end = Math.min(length, Math.ceil((offset + space) / cell));
  const minimum = Math.ceil(spacing / cell);

  if (minimum <= 1)
    return Array.from(
      { length: Math.max(0, end - start) },
      (_, i) => start + i,
    );

  // Use round, one-based line numbers between the two ends of a dense axis.
  const magnitude = 10 ** Math.floor(Math.log10(minimum));
  const step = Math.ceil(minimum / magnitude) * magnitude;
  const indices: number[] = [];

  if (start === 0 && end > 0) indices.push(0);
  for (
    let line = (Math.floor(start / step) + 1) * step;
    line <= end;
    line += step
  ) {
    if (line > minimum && length - line >= minimum) indices.push(line - 1);
  }
  if (end === length && start < end && length > minimum)
    indices.push(length - 1);

  return indices;
}

// Both coordinates of the shortest path are monotone. Keep the segment
// crossing each viewport boundary without scanning the rest of the file.
export function pathWindow(
  points: Point[],
  left: number,
  top: number,
  right: number,
  bottom: number,
) {
  const lowerBound = (before: (p: Point) => boolean) => {
    let lo = 0,
      hi = points.length;

    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);

      if (before(points[mid])) lo = mid + 1;
      else hi = mid;
    }

    return lo;
  };
  const start = Math.max(0, lowerBound((p) => p.x < left || p.y < top) - 1);
  const end = lowerBound((p) => p.x <= right && p.y <= bottom) + 1;

  return { start, points: points.slice(start, end) };
}
