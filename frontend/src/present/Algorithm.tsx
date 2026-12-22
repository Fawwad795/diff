import { useLayoutEffect, useRef } from "react";
import { myersSteps } from "@diff/engine";
import { ArrowDown, ArrowDownRight, ArrowRight } from "lucide-react";

import { Count, sections } from "./Alignment";

import { replay } from "@/explain/replay";

const a = [..."ABCD"],
  b = [..."AXBD"];
const run = myersSteps(a, b);
const picture = replay(run, run.length);
const names: Record<string, string> = {
  A: sections[0],
  B: sections[1],
  C: sections[2],
  D: sections[3],
  X: "Health insurance",
};
const moves = ["Delete C", "Insert X", "Keep a match"];
const captions = [
  "Two versions",
  "One block per line",
  "One letter per block",
  "Delete everything.",
  "Build it again.",
  "4 deletions + 4 insertions",
  "What can we keep?",
  "Keep A",
  "Insert X",
  "Keep B",
  "Delete C",
  "Keep D",
  "Same result. Fewer edits.",
];

export function Algorithm({ step: s }: { step: number }) {
  const sequence = useRef<HTMLDivElement>(null);
  const phase = Math.min(2, s);

  const positions = useRef<DOMRect[]>([]);

  useLayoutEffect(() => {
    const blocks =
      sequence.current?.querySelectorAll<HTMLElement>(".sequence-letter");

    if (!blocks || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const before = positions.current;

    positions.current = Array.from(blocks, (b) => b.getBoundingClientRect());
    const animations = positions.current.map((rect, i) => {
      const old = before[i];

      if (!old || !rect.width || !old.width) return;
      const dx = old.left - rect.left + (old.width - rect.width) / 2;
      const dy = old.top - rect.top + (old.height - rect.height) / 2;

      if (Math.abs(dx) + Math.abs(dy) < 1) return;

      return blocks[i].animate(
        [
          {
            transform: `translate(${dx}px,${dy}px) scale(${old.width / rect.width})`,
          },
          { transform: "none" },
        ],
        { duration: 600, easing: "cubic-bezier(.2,.75,.22,1)" },
      );
    });

    return () => animations.forEach((a) => a?.cancel());
  }, [phase]);
  if (s >= 14) return <Graph step={s} />;
  if (s === 13)
    return (
      <div className="rise">
        <h1>Shortest Edit Script (SES)</h1>
        <p className="definition">
          The fewest insertions and deletions needed to transform one version
          into another.
        </p>
        <Legend />
      </div>
    );
  const waste = s >= 3 && s <= 5;
  const result = s >= 12;

  return (
    <>
      <h1 key={s} className="rise">
        {captions[s]}
      </h1>
      <div ref={sequence} className={"sequences phase" + phase}>
        {[a, b].map((letters, i) => (
          <div key={i}>
            <header>{i ? "Revised" : "Original"}</header>
            {letters.map((letter, j) => {
              const edit = i ? letter === "X" : letter === "C";
              const lit =
                s >=
                [
                  [7, 9, 10, 11],
                  [7, 8, 9, 11],
                ][i][j];
              const color = waste
                ? i
                  ? s >= 4
                    ? "plus"
                    : ""
                  : "minus"
                : lit
                  ? edit
                    ? i
                      ? "plus"
                      : "minus"
                    : "kept"
                  : "";

              return (
                <div
                  key={letter}
                  className={color}
                  style={{ transitionDelay: waste ? j * 90 + "ms" : "0ms" }}
                >
                  {s >= 1 && <span className="sequence-letter">{letter}</span>}
                  {s < 2 && <span>{names[letter]}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="script">
        {s >= 3 && s <= 5 && (
          <>
            {(s === 3 ? a : b).map((l, i) => (
              <div
                key={s === 3 ? "del" + l : l}
                className={s === 3 ? "minus vanish" : "plus rise"}
                style={{ animationDelay: i * 100 + "ms" }}
              >
                {l}
              </div>
            ))}
          </>
        )}
        {s >= 7 &&
          picture.ops!.slice(0, s - 6).map((op, i) =>
            op.kind === "delete" && result ? null : (
              <div
                key={i}
                className={
                  "rise " +
                  (op.kind === "delete"
                    ? "minus"
                    : op.kind === "insert"
                      ? "plus"
                      : "kept")
                }
              >
                {op.kind === "insert" ? b[op.b] : a[op.a]}
              </div>
            ),
          )}
      </div>
      <h2 className="outcome">
        {waste ? (
          <span key={s}>
            <Count value={s === 3 ? 4 : 8} /> edits
            {s === 5 ? " · nothing kept" : ""}
          </span>
        ) : result ? (
          <>
            <s>8 edits</s>　<span className="green">2 edits</span>　 1 insertion
            + 1 deletion
          </>
        ) : s >= 7 ? (
          [
            "Keep · free",
            "Insert · +1",
            "Keep · free",
            "Delete · +1",
            "Keep · free",
          ][s - 7]
        ) : null}
      </h2>
    </>
  );
}
function Legend() {
  return (
    <div className="legend">
      <span>
        <ArrowDownRight aria-hidden /> Keep · 0
      </span>
      <span className="green">
        <ArrowDown aria-hidden /> Insert · 1
      </span>
      <span className="red">
        <ArrowRight aria-hidden /> Delete · 1
      </span>
    </div>
  );
}
const grid = [0, 1, 2, 3, 4];

export function Plot({
  budget,
  trace = false,
  example = -1,
}: {
  budget: number;
  trace?: boolean;
  example?: number;
}) {
  const lines = picture.segments.filter((p) => p.d <= budget);
  const path = picture.backSegments;
  const sample = [path[1], path[3], path[4]][example];

  return (
    <svg
      aria-label="Edit graph from ABCD to AXBD"
      className="plot"
      role="img"
      viewBox="-105 -95 540 540"
    >
      <text x="200" y="-65">
        Original
      </text>
      <text transform="translate(-72 200) rotate(-90)">Revised</text>
      {grid.map((i) => (
        <g key={i}>
          <path
            d={`M0 ${100 * i}h400 M${100 * i} 0v400`}
            stroke="var(--separator)"
            strokeWidth="2"
          />
          <text x={100 * i + 50} y="-15">
            {a[i]}
          </text>
          <text x="-30" y={100 * i + 60}>
            {b[i]}
          </text>
          {grid.map((j) => (
            <circle
              key={j}
              cx={100 * i}
              cy={100 * j}
              fill="var(--muted)"
              r={i === j && (i === 4 || !i) ? 10 : 5}
            />
          ))}
        </g>
      ))}
      {[
        ...lines,
        ...(trace
          ? path
          : sample
            ? [{ from: sample.to, to: sample.from }]
            : []),
      ].map(({ from, to }, i) => {
        const color =
          from.x === to.x
            ? "var(--logo-added)"
            : from.y === to.y
              ? "var(--logo-removed)"
              : "var(--foreground)";

        return (
          <g
            key={i + "-" + from.x + from.y + to.x + to.y}
            opacity={trace && i < lines.length ? 0.18 : 1}
          >
            <path
              className="draw"
              d={`M${from.x * 100} ${from.y * 100}L${to.x * 100} ${to.y * 100}`}
              pathLength="1"
              stroke={color}
              strokeLinecap="round"
              strokeWidth="9"
              style={{
                animationDelay:
                  trace && i >= lines.length
                    ? (i - lines.length) * 100 + "ms"
                    : budget === 2 && !trace
                      ? lines[i].d * 95 + "ms"
                      : "0ms",
              }}
            />
            <circle cx={to.x * 100} cy={to.y * 100} fill={color} r="10" />
          </g>
        );
      })}
    </svg>
  );
}
function Graph({ step: s }: { step: number }) {
  return (
    <div className="split rise">
      <Plot budget={s - 18} example={s - 15} trace={s >= 21} />
      <div>
        <h1 key={s} className="rise">
          {s === 14
            ? "Find a path."
            : s < 18
              ? moves[s - 15]
              : s < 21
                ? `Edit budget · ${s - 18}`
                : s === 21
                  ? "2 edits reach the end."
                  : "Myers’ Difference Algorithm"}
        </h1>
        <p key={"caption" + s} className="rise">
          {
            [
              "Start at the top left. Finish at the bottom right.",
              "Move right to remove one original line.",
              "Move down to add one revised line.",
              "Move diagonally for free when the letters match.",
              "Keep A. The next letters differ.",
              "Try both directions. Keep B after inserting X.",
              "The first round to reach the corner wins.",
              "Follow the saved choices back to the start.",
              "Keep the furthest point on each diagonal.",
              "Try one more edit each round. Follow matches for free.",
            ][s - 14]
          }
        </p>
        <Legend />
      </div>
    </div>
  );
}
