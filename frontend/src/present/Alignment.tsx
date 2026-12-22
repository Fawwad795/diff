import { useEffect, useState } from "react";
export const sections = [
  "Monthly salary",
  "Annual leave",
  "Notice period",
  "Probation",
  "Working hours",
  "Confidentiality",
];

export function Count({ value }: { value: number }) {
  const [n, set] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(value);

      return;
    }
    const start = performance.now();
    let id: number;

    function tick(now: number) {
      const t = Math.min(1, (now - start) / 750);

      set(Math.round(value * (1 - (1 - t) ** 2)));
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(id);
  }, [value]);

  return <>{n}</>;
}

export function Alignment({ step: s }: { step: number }) {
  const shifted = s >= 4,
    aligned = s >= 8,
    wrong = s >= 6 && s <= 8;

  if (s >= 12)
    return (
      <div className="rise">
        <div className="thousands">
          {Array.from({ length: 50 }, (_, i) => (
            <i key={i} style={{ animationDelay: i * 9 + "ms" }} />
          ))}
        </div>
        <h1 key={s} className="question">
          {s === 12
            ? "One insertion can make thousands of lines look different."
            : "How do we find the changes that actually matter?"}
        </h1>
      </div>
    );

  return (
    <>
      <h1>
        {s < 3
          ? "Why is this so difficult?"
          : s < 5
            ? "Add one clause."
            : s < 8
              ? "Compare by line number."
              : "Match the content."}
      </h1>
      <div className="align-pair">
        {[0, 1].map((i) => (
          <div key={i} className="sheet list">
            <header>{i ? "Revised" : "Original"}</header>
            {sections.map((label, j) => (
              <div
                key={label}
                className={wrong && j > 0 ? "minus" : ""}
                style={{
                  transform: `translateY(${i && j && shifted ? 100 : 0}%)`,
                }}
              >
                <small>{j + 1 + Number(i && j > 0 && shifted)}</small>
                {label}
              </div>
            ))}
            {!!i && s >= 3 && (
              <div
                className={
                  "inserted " +
                  (s === 3
                    ? "preview"
                    : s >= 10
                      ? "plus"
                      : wrong
                        ? "minus"
                        : "")
                }
              >
                <small>2</small>Health insurance
              </div>
            )}
          </div>
        ))}
        <svg aria-hidden preserveAspectRatio="none" viewBox="0 0 100 700">
          {s >= 1 &&
            sections.map((label, j) => (
              <line
                key={label}
                pathLength="1"
                stroke={
                  wrong && j
                    ? "var(--logo-removed)"
                    : s === 2 || aligned
                      ? "var(--logo-added)"
                      : "var(--muted)"
                }
                style={{
                  transform: `rotate(${aligned && j ? 45 : 0}deg) scaleX(${aligned && j ? Math.SQRT2 : 1})`,
                  transformOrigin: `0px ${50 + j * 100}px`,
                  animationDelay: j * 70 + "ms",
                }}
                x1="0"
                x2="100"
                y1={50 + j * 100}
                y2={50 + j * 100}
              />
            ))}
        </svg>
        {s === 5 && <div className="scan" />}
      </div>
      <h2 key={s} className="rise outcome">
        {s === 2 ? (
          "All six lines match."
        ) : s === 7 ? (
          <span className="red">
            <Count value={6} /> positional mismatches
          </span>
        ) : s === 11 ? (
          <span className="green">1 insertion · 0 deletions</span>
        ) : s === 6 ? (
          "Five different pairs and one extra line."
        ) : null}
      </h2>
    </>
  );
}
