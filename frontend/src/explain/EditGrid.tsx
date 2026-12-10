// The edit grid of the Explain tab, drawn in SVG. Old text runs across the
// top and new text down the side. A diagonal move keeps an item, a move right
// deletes an old item and a move down inserts a new one.

import type { Point } from "@diff/engine";
import type { Picture } from "./replay";

const CELL = 40;
const LEFT = 48; // room for the row labels
const TOP = 44; // room for the column labels
const PAD = 12;

interface EditGridProps {
  /** A short label for each old item, shown across the top. */
  aLabels: string[];
  /** A short label for each new item, shown down the side. */
  bLabels: string[];
  picture: Picture;
}

const px = (x: number) => LEFT + x * CELL;
const py = (y: number) => TOP + y * CELL;

export function EditGrid({ aLabels, bLabels, picture }: EditGridProps) {
  const n = aLabels.length;
  const m = bLabels.length;
  const width = px(n) + PAD;
  const height = py(m) + PAD;
  const onGrid = (p: Point) => p.x >= 0 && p.y >= 0 && p.x <= n && p.y <= m;
  const walkingBack = picture.edits !== null;
  const { k, point } = picture;

  // The ends of diagonal k inside the grid, where x - y = k.
  let diagonal: [Point, Point] | null = null;

  if (k !== null) {
    const start = { x: Math.max(0, k), y: Math.max(0, -k) };
    const length = Math.min(n - start.x, m - start.y);

    if (length >= 0) {
      diagonal = [start, { x: start.x + length, y: start.y + length }];
    }
  }

  return (
    <svg
      aria-label={`Edit grid: ${n} old items across the top, ${m} new items down the side`}
      className="h-auto w-full font-mono"
      role="img"
      style={{ maxWidth: width }}
      viewBox={`0 0 ${width} ${height}`}
    >
      <text className="fill-muted text-[11px]" x={LEFT} y={12}>
        old →
      </text>
      <text className="fill-muted text-[11px]" x={4} y={TOP - 8}>
        new ↓
      </text>

      {aLabels.map((label, x) => (
        <text
          key={x}
          className="fill-foreground text-sm font-semibold"
          textAnchor="middle"
          x={px(x) + CELL / 2}
          y={TOP - 10}
        >
          {label}
        </text>
      ))}
      {bLabels.map((label, y) => (
        <text
          key={y}
          className="fill-foreground text-sm font-semibold"
          dominantBaseline="central"
          textAnchor="middle"
          x={LEFT - 18}
          y={py(y) + CELL / 2}
        >
          {label}
        </text>
      ))}

      {/* Compared cells are shaded and marked; the rest stay blank. */}
      {[...picture.cells].map(([key, same]) => {
        const [x, y] = key.split(",").map(Number);

        return (
          <g key={key}>
            <rect
              fill={same ? "var(--explain-same)" : "var(--explain-differ)"}
              height={CELL}
              width={CELL}
              x={px(x)}
              y={py(y)}
            />
            <text
              className="text-sm"
              dominantBaseline="central"
              fill={
                same ? "var(--explain-same-mark)" : "var(--explain-differ-mark)"
              }
              textAnchor="middle"
              x={px(x) + CELL / 2}
              y={py(y) + CELL / 2}
            >
              {same ? "=" : "≠"}
            </text>
          </g>
        );
      })}

      {/* Grid lines. */}
      <g className="stroke-border" strokeWidth={1}>
        {Array.from({ length: n + 1 }, (_, x) => (
          <line key={`v${x}`} x1={px(x)} x2={px(x)} y1={py(0)} y2={py(m)} />
        ))}
        {Array.from({ length: m + 1 }, (_, y) => (
          <line key={`h${y}`} x1={px(0)} x2={px(n)} y1={py(y)} y2={py(y)} />
        ))}
      </g>

      {diagonal && !walkingBack && (
        <line
          className="stroke-accent"
          opacity={0.6}
          strokeDasharray="4 4"
          strokeWidth={1.5}
          x1={px(diagonal[0].x)}
          x2={px(diagonal[1].x)}
          y1={py(diagonal[0].y)}
          y2={py(diagonal[1].y)}
        />
      )}

      {/* Earlier rounds in grey first, so the current round is drawn on top. */}
      {[false, true].map((current) =>
        picture.segments
          .filter((s) => onGrid(s.from) && onGrid(s.to))
          .filter((s) => (!walkingBack && s.d === picture.d) === current)
          .map((s, i) => (
            <line
              key={`${current}-${i}`}
              className={current ? "stroke-accent" : "stroke-muted"}
              opacity={current ? 1 : 0.55}
              strokeLinecap="round"
              strokeWidth={current ? 3.5 : 2}
              x1={px(s.from.x)}
              x2={px(s.to.x)}
              y1={py(s.from.y)}
              y2={py(s.to.y)}
            />
          )),
      )}

      {/* The walk back: the shortest path itself. */}
      {picture.backSegments.map((s, i) => (
        <line
          key={i}
          className="stroke-accent"
          strokeLinecap="round"
          strokeWidth={4.5}
          x1={px(s.from.x)}
          x2={px(s.to.x)}
          y1={py(s.from.y)}
          y2={py(s.to.y)}
        />
      ))}

      {point && onGrid(point) && (
        <circle
          className="fill-background stroke-accent"
          cx={px(point.x)}
          cy={py(point.y)}
          r={7}
          strokeWidth={3}
        />
      )}
    </svg>
  );
}
