import type { Point } from "@diff/engine";
import type { Picture } from "./replay";

import { useState } from "react";

import { ExploreButton } from "./GridExplorer";
import { axis, project, visibleRoute, PAGE, type Band } from "./grid";

export interface Selection {
  x?: number;
  y?: number;
}
interface Props {
  a: string[];
  b: string[];
  example: boolean;
  points: Point[];
  count: number;
  picture: Picture | null;
  selection: Selection | null;
  active: Selection;
  pick: (item: Selection | null) => void;
}

const CELL = 46;
const folded = (band: Band) => band.end - band.start > 1;
const around = (n: number, size: number) =>
  Math.max(0, Math.min(size - PAGE, n - PAGE / 2));

export function EditGrid({
  a,
  b,
  example,
  points,
  count,
  picture,
  selection,
  active,
  pick,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [manual, setManual] = useState<Point | null>(null);
  const point = picture ? (picture.point ?? { x: 0, y: 0 }) : points[count];
  const start =
    manual && selection
      ? manual
      : { x: around(point.x, a.length), y: around(point.y, b.length) };
  const columns = axis(a.length, expanded ? start.x : null);
  const rows = axis(b.length, expanded ? start.y : null);
  const large = a.length > PAGE + 1 || b.length > PAGE + 1;
  const coords = ({ x, y }: Point) => [
    project(columns, x) * CELL,
    project(rows, y) * CELL,
  ];
  const [cx, cy] = coords(point);
  const w = columns.length * CELL,
    h = rows.length * CELL;
  const inside = ({ x, y }: Point) =>
    x >= 0 && y >= 0 && x <= a.length && y <= b.length;
  const path = (ps: Point[]) => ps.map((p) => coords(p).join(",")).join(" ");
  const examine = (item: Selection) => {
    setManual(start);
    pick(item);
  };
  const open = (dim: "x" | "y", n: number) => {
    setManual({
      ...start,
      [dim]: around(n, dim === "x" ? a.length : b.length),
    });
    setExpanded(true);
    pick({ [dim]: n });
  };
  const labels = (bands: Band[], dim: "x" | "y") =>
    bands.map((band, i) => {
      const x = dim === "x";
      const items = x ? a : b;
      const name = x ? "Original" : "Revised";
      const gap = folded(band);
      const label = gap
        ? "Expand " + name + " " + (band.start + 1) + "–" + band.end
        : name + " " + (band.start + 1);
      const selected = active[dim];

      return (
        <button
          key={dim + band.start}
          aria-label={label}
          aria-pressed={
            selected !== undefined &&
            selected >= band.start &&
            selected < band.end
          }
          className="axis-label"
          data-gap={gap}
          style={{ gridColumn: x ? i + 2 : 1, gridRow: x ? 1 : i + 2 }}
          title={gap ? label : items[band.start]}
          type="button"
          onClick={() =>
            gap
              ? open(dim, band.start === 0 ? band.end - 1 : band.start)
              : examine({ [dim]: band.start })
          }
        >
          {gap ? "…" : example ? items[band.start] : band.start + 1}
        </button>
      );
    });
  const controls = (dim: "x" | "y", length: number) => {
    if (length <= PAGE + 1) return null;
    const label = dim === "x" ? "Original" : "Revised";

    return (
      <label className="flex items-center gap-2 text-xs">
        {label}
        <input
          aria-label={"Browse " + label}
          max={length - PAGE}
          min={0}
          type="range"
          value={start[dim]}
          onChange={(event) => {
            const n = Number(event.target.value);

            setManual({ ...start, [dim]: n });
            pick({ [dim]: n });
          }}
        />
        <span>
          {start[dim] + 1}–{start[dim] + PAGE} / {length}
        </span>
      </label>
    );
  };
  const strokes = [new Set<string>(), new Set<string>(), new Set<string>()];
  const segment = (from: Point, to: Point, layer: number) => {
    if (!inside(from) || !inside(to)) return;
    const xy = (p: Point) => coords(p).map(Math.round).join(",");

    strokes[layer].add("M" + xy(from) + "L" + xy(to));
  };

  if (picture) {
    for (const s of picture.segments)
      segment(
        s.from,
        s.to,
        picture.edits === null && s.d === picture.d ? 1 : 0,
      );
    for (const s of picture.backSegments) segment(s.from, s.to, 2);
  }
  const recent = picture ? null : visibleRoute(points, count, columns, rows);

  return (
    <div className="panel grid-panel">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-sm font-medium">Edit grid</h2>
        <div className="flex flex-wrap items-center gap-3">
          {large && (
            <button
              aria-expanded={expanded}
              className="grid-link"
              type="button"
              onClick={() => {
                setExpanded(!expanded);
                setManual(null);
                pick(null);
              }}
            >
              {expanded ? "Collapse middle" : "Expand grid"}
            </button>
          )}
          <ExploreButton
            a={a}
            b={b}
            count={count}
            example={example}
            picture={picture}
            points={points}
          />
        </div>
      </div>
      {expanded && (
        <div className="grid gap-2 my-3">
          {controls("x", a.length)}
          {controls("y", b.length)}
        </div>
      )}
      <div className="grid-viewport">
        <div className="axis-frame">
          <span className="axis-strip original-axis">Original</span>
          <span className="axis-strip revised-axis">Revised</span>
          <div
            className="edit-matrix"
            style={
              {
                "--columns": Math.max(1, columns.length),
                "--rows": Math.max(1, rows.length),
              } as React.CSSProperties
            }
          >
            {labels(columns, "x")}
            {labels(rows, "y")}
            {rows.map((r, j) =>
              columns.map((c, i) => {
                const gap = folded(r) || folded(c);
                const match = gap
                  ? undefined
                  : picture?.cells.get(c.start + "," + r.start);

                return (
                  <button
                    key={i + "," + j}
                    aria-label={
                      gap
                        ? "Expand hidden lines"
                        : "Compare " + (c.start + 1) + " with " + (r.start + 1)
                    }
                    className="matrix-cell"
                    data-gap={gap}
                    data-same={match}
                    data-selected={
                      selection?.x === c.start || selection?.y === r.start
                    }
                    style={{ gridColumn: i + 2, gridRow: j + 2 }}
                    tabIndex={-1}
                    type="button"
                    onClick={() => {
                      if (gap) {
                        setExpanded(true);
                        setManual({
                          x: around(c.start, a.length),
                          y: around(r.start, b.length),
                        });
                      } else setManual(start);
                      pick({ x: c.start, y: r.start });
                    }}
                  >
                    {match === undefined ? "" : match ? "=" : "≠"}
                  </button>
                );
              }),
            )}
            <svg
              aria-hidden
              className="grid-overlay"
              preserveAspectRatio="none"
              viewBox={"0 0 " + Math.max(w, CELL) + " " + Math.max(h, CELL)}
            >
              {strokes.map((set, i) => (
                <path
                  key={i}
                  d={[...set].join("")}
                  fill="none"
                  opacity={i ? 1 : 0.32}
                  stroke={i ? "var(--accent)" : "var(--muted)"}
                  strokeWidth={i ? 3 : 1.6}
                />
              ))}
              {recent && (
                <polyline
                  fill="none"
                  points={path(recent)}
                  stroke="var(--accent)"
                  strokeWidth="3.5"
                />
              )}
              {recent &&
                recent.slice(1).map((p, i) => {
                  const from = recent[i];
                  const [x1, y1] = coords(from),
                    [x2, y2] = coords(p);

                  if (from.x !== p.x && from.y !== p.y) return null;

                  return (
                    <line
                      key={i}
                      stroke={
                        from.x === p.x
                          ? "var(--diff-added-mark)"
                          : "var(--diff-removed-mark)"
                      }
                      strokeWidth={4}
                      x1={x1}
                      x2={x2}
                      y1={y1}
                      y2={y2}
                    />
                  );
                })}
              {inside(point) && (
                <circle
                  cx={cx}
                  cy={cy}
                  fill="var(--surface)"
                  r={6}
                  stroke="var(--accent)"
                  strokeWidth={3}
                />
              )}
            </svg>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted">
        Select a label or cell to inspect the text.
        {large && !expanded
          ? " Dotted bands fold the middle. Select … to open them."
          : ""}
      </p>
    </div>
  );
}
