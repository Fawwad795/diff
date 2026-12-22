import { MAX_EDITS } from "@diff/engine";

import csv from "../../../engine/bench/results.csv?raw";

import { Count } from "./Alignment";
import { Plot } from "./Algorithm";

const rows = csv
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => {
    const [sweep, algorithm, n, m, , d, time, stored] = line.split(",");

    return {
      sweep,
      algorithm,
      n: +n,
      m: +m,
      d: +d,
      time: +time,
      stored: +stored,
    };
  });
const race = rows.filter((p) => p.sweep === "1" && p.n === 5000);
const myers = race.find((p) => p.algorithm === "myers")!;
const lcs = race.find((p) => p.algorithm === "lcs")!;
const series = ["myers", "lcs"].map((name) =>
  rows.filter((p) => p.sweep === "2" && p.algorithm === name),
);
const fmt = (n: number) => n.toLocaleString("en-US");

export function Performance({ step: s }: { step: number }) {
  if (s >= 12) return <Chart step={s} />;
  if (s >= 6) return <Race step={s} />;
  if (s < 3)
    return (
      <>
        <h1>How fast is it?</h1>
        <div className="variables">
          {["ABCD", "AXBD"].slice(0, s + 1).map((word, i) => (
            <div key={word} className="rise">
              <span>{i ? "Revised" : "Original"}</span>
              {[...word].map((l) => (
                <b
                  key={l}
                  className={
                    s < 2 ? "" : l === "C" ? "minus" : l === "X" ? "plus" : ""
                  }
                >
                  {l}
                </b>
              ))}
              <strong>{i ? "M" : "N"} = 4</strong>
            </div>
          ))}
        </div>
        <h2 className="outcome">
          {s === 2 && "D = 2　·　1 insertion + 1 deletion"}
        </h2>
      </>
    );

  return (
    <>
      <h1>How much work?</h1>
      <div className="theory split">
        <div>
          <h2>Dynamic programming LCS</h2>
          <div className="matrix">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} style={{ animationDelay: i * 40 + "ms" }} />
            ))}
          </div>
          <strong>O(N × M)</strong>
          {s < 5 && <p>Compare every pair of lines.</p>}
        </div>
        {s >= 4 && (
          <div className="rise">
            <h2>Myers’ Difference Algorithm</h2>
            <Plot budget={2} />
            <strong>O((N + M) × D)</strong>
            {s < 5 && <p>More edits widen the search.</p>}
          </div>
        )}
      </div>
      {s === 5 ? (
        <section className="space-comparison rise">
          <h2>Space complexity</h2>
          <p>Table space · O(N × M)</p>
          <p>Trace space · O((D + 1)²)</p>
        </section>
      ) : (
        <div
          className="foot"
          style={{ visibility: s === 3 ? "visible" : "hidden" }}
        >
          Time depends on the two document sizes.
        </div>
      )}
    </>
  );
}
function Race({ step: s }: { step: number }) {
  return (
    <div className="race rise" data-intro={s === 6}>
      <div className="race-heading">
        <h1>
          {fmt(myers.n)} → {fmt(myers.m)} lines
        </h1>
        <p>{myers.d} edits · Algorithm time only · Median of 5 runs</p>
      </div>
      <div className="tracks">
        {s >= 7 &&
          [lcs, myers].map((r, i) => (
            <div key={r.algorithm} className="rise">
              <b>{i ? "Myers" : "LCS"}</b>
              <div>
                <i
                  className={i === 1 && s >= 8 ? "myers-finish" : undefined}
                  style={{
                    transform: s >= 8 ? "scaleX(1)" : "scaleX(0)",
                    transitionDuration: (1800 * r.time) / lcs.time + "ms",
                  }}
                />
              </div>
              <strong>{s >= 9 && r.time.toFixed(3) + " ms"}</strong>
            </div>
          ))}
      </div>
      <h1 className="green">
        {s >= 10 && (
          <>
            ≈ <Count value={Math.round(lcs.time / myers.time)} />× faster
          </>
        )}
      </h1>
      <div className="foot">
        {s === 6 && "How long will each algorithm take?"}
        {s === 11 &&
          `Estimated integers · LCS table ${fmt(lcs.stored)} · Myers trace ${myers.stored} + working array ${fmt(2 * Math.min(myers.n + myers.m, MAX_EDITS) + 3)}`}
      </div>
    </div>
  );
}
function Chart({ step: s }: { step: number }) {
  const x = (d: number) => 65 + d * 0.39,
    y = (t: number) => 302 - t * 10;
  const ends = series.map((points) => points[points.length - 1]);

  return (
    <div className="rise">
      <h1>
        {s === 12
          ? "What if more lines change?"
          : s === 13
            ? "LCS wins at 1,967 edits."
            : "Similar documents favour Myers."}
      </h1>
      <p>2,000 → 1,999 lines</p>
      <svg
        aria-label="Median runtime versus minimum edits, linear axes"
        className="chart"
        viewBox="-48 0 1128 375"
      >
        <text textAnchor="middle" transform="translate(-18 177) rotate(-90)">
          Median Algorithm Time (ms)
        </text>
        {[0, 5, 10, 15, 20, 25].map((t) => (
          <g key={t}>
            <text textAnchor="end" x="46" y={y(t) + 7}>
              {t}
            </text>
            <path d={`M65 ${y(t)}h780`} stroke="var(--separator)" />
          </g>
        ))}
        {[0, 500, 1000, 1500, 2000].map((d) => (
          <text key={d} textAnchor="middle" x={x(d)} y="334">
            {fmt(d)}
          </text>
        ))}
        <text textAnchor="middle" x="455" y="369">
          Minimum edits (D)
        </text>
        {s >= 13 && (
          <rect
            fill="var(--explain-differ)"
            height="270"
            width="40"
            x={x(1900)}
            y="31"
          />
        )}
        {series.map((points, i) => (
          <g key={i} color={i ? "var(--foreground)" : "var(--diff-added-mark)"}>
            <polyline
              className="draw"
              fill="none"
              pathLength="1"
              points={points.map((r) => x(r.d) + "," + y(r.time)).join(" ")}
              stroke="currentColor"
              strokeWidth="4"
            />
            {points.map((r) => (
              <circle
                key={r.d}
                cx={x(r.d)}
                cy={y(r.time)}
                fill="currentColor"
                r="5"
              />
            ))}
            <text fill="currentColor" x="865" y={y(ends[i].time) + 7}>
              {i ? "LCS" : "Myers"} · {ends[i].time}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
