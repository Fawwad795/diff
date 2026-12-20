import type { Point, Op } from "@diff/engine";

export const PAGE = 8;
export interface Band {
  start: number;
  end: number;
}

export function axis(size: number, offset: number | null): Band[] {
  const bands: Band[] = [];
  const lines = (from: number, to: number) => {
    for (let i = from; i < to; i++) bands.push({ start: i, end: i + 1 });
  };

  if (size <= PAGE + 1) lines(0, size);
  else if (offset === null) {
    lines(0, PAGE / 2);
    bands.push({ start: PAGE / 2, end: size - PAGE / 2 });
    lines(size - PAGE / 2, size);
  } else {
    const start = Math.min(Math.max(0, offset), size - PAGE);

    if (start) bands.push({ start: 0, end: start });
    lines(start, start + PAGE);
    if (start + PAGE < size) bands.push({ start: start + PAGE, end: size });
  }

  return bands;
}

/** Continuous within a folded interval, exact on every visible boundary. */
export function project(bands: Band[], n: number) {
  const i = bands.findIndex((b) => n < b.end);

  if (i < 0) return bands.length;
  const b = bands[i];

  return i + (n - b.start) / (b.end - b.start);
}

export function route(ops: Op[]) {
  const points: Point[] = [{ x: 0, y: 0 }];
  let x = 0,
    y = 0;

  for (const op of ops) {
    if (op.kind !== "insert") x++;
    if (op.kind !== "delete") y++;
    points.push({ x, y });
  }

  return points;
}

/** Skip interiors of folded rectangles. The path is monotone, so binary
 * search finds the first point outside either band in logarithmic time. */
export function visibleRoute(
  points: Point[],
  through: number,
  columns: Band[],
  rows: Band[],
) {
  const path: Point[] = [];
  let i = 0;

  while (i < through) {
    const p = points[i];

    path.push(p);
    const right = columns.find((b) => b.end > p.x)?.end ?? Infinity;
    const bottom = rows.find((b) => b.end > p.y)?.end ?? Infinity;
    let low = i + 1,
      high = through;

    while (low < high) {
      const mid = Math.floor((low + high) / 2);

      if (points[mid].x < right && points[mid].y < bottom) low = mid + 1;
      else high = mid;
    }
    i = low;
  }
  path.push(points[through]);

  return path;
}
