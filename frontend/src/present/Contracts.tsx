import { useState, useEffect } from "react";

import { DiffMark } from "@/components/logo";

export function Brand() {
  return (
    <div className="brand">
      <DiffMark />
      Diff
    </div>
  );
}
export function Cover({ step: s }: { step: number }) {
  return (
    <>
      <div aria-hidden className="fold" data-phase={s}>
        {[0, 1].map((i) => (
          <div key={i} className="sheet miniature">
            <b>Employment agreement</b>
            {[78, 100, 65, 94, 82, 98, 70, 88].map((w, j) => (
              <div
                key={j}
                className={j === 3 ? "minus" : j === 4 ? "plus" : ""}
              >
                <i
                  style={{
                    width:
                      ((j === 3 && i && s < 2) || (j === 4 && s >= 2)
                        ? 59
                        : w) + "%",
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      {s >= 4 && (
        <div className="intro rise">
          <Brand />
          <h1>See what changed.</h1>
          <div style={{ visibility: s === 5 ? "visible" : "hidden" }}>
            {s === 5 && (
              <div className="rise">
                <p>CS-251 · Design and Analysis of Algorithms</p>
                <strong>
                  <span>Syed Fawwad Ahmed</span>
                  <span>Md. Shaheer Saleh</span>
                  <span>Md. Jahanzeb Babar</span>
                </strong>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
export const clauses = [
  [
    "Monthly salary",
    "Your gross monthly salary is PKR ",
    "250,000",
    "225,000",
    ", payable on the last working day of each month.",
  ],
  [
    "Annual leave",
    "You are entitled to ",
    "25",
    "15",
    " days of paid annual leave, subject to approval by your manager.",
  ],
  [
    "Notice period",
    "Either party may end this agreement by giving ",
    "30",
    "90",
    " days of written notice.",
  ],
];
const company = "Cedar Works Ltd.";
const title = "Employment agreement";
const opening =
  "Amina Raza joins our Islamabad office as a product designer on 1 July 2026.";
const fixed = [
  "This appointment includes a three-month probation period.",
  "Office hours are 9 am to 5 pm, Monday to Friday.",
  "All client records must remain confidential.",
];

export function contract(i: number) {
  return [
    company,
    title,
    opening,
    ...clauses.flatMap(([name, before, a, b, after], j) => [
      name,
      before + (i ? b : a) + after,
      fixed[j],
    ]),
  ].join("\n");
}
function Timer() {
  const [time, set] = useState(10);

  useEffect(() => {
    const id = setInterval(() => set((n) => Math.max(0, n - 1)), 1000);

    return () => clearInterval(id);
  }, []);

  return <span className="timer">{time}</span>;
}
export function Contracts({ step: s }: { step: number }) {
  const focus = s >= 4 && s <= 6;

  return (
    <>
      <h1>
        {s < 2
          ? "“Just a few formatting fixes.”"
          : s <= 3
            ? "Can you spot the difference?"
            : focus
              ? clauses[s - 4][0]
              : s === 7
                ? "Three changes on one page."
                : s === 8
                  ? "Now imagine 50 pages."
                  : ""}
        {s === 3 && <Timer />}
      </h1>
      <div
        className="papers"
        data-focus={focus}
        data-single={!s}
        data-stack={s >= 8}
      >
        {[0, 1].map((i) => (
          <article key={i} className="sheet agreement" data-side={i}>
            <header>
              {company}
              <span>{i ? "Revised" : "Original"}</span>
            </header>
            <h2>{title}</h2>
            <p>{opening}</p>
            {clauses.map(([name, before, a, b, after], j) => (
              <section key={name} data-active={focus && j === s - 4}>
                <b>
                  0{j + 1}　{name}
                </b>
                <p>
                  {before}
                  <mark
                    className={
                      s >= 4 + j && s <= 7 ? (i ? "plus" : "minus") : ""
                    }
                  >
                    {i ? b : a}
                  </mark>
                  {after}
                </p>
                <p>{fixed[j]}</p>
              </section>
            ))}
          </article>
        ))}
        {focus && (
          <div key={s} className="lens rise">
            {[0, 1].map((i) => (
              <strong key={i} className={i ? "plus" : "minus"}>
                {i ? "+" : "−"} {s === 4 ? "PKR " : ""}
                {clauses[s - 4][2 + i]}
                {s === 4 ? "" : " days"}
              </strong>
            ))}
          </div>
        )}
      </div>
      {s === 9 && (
        <h1 className="rise question">
          What if the change you missed was the one that mattered most?
        </h1>
      )}
    </>
  );
}
