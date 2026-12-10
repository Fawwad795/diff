// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { extractUnits } from "../../src/adapters/docx";
import { applyDocxOps, DocxOp } from "../../src/viewer/docxInline";

/** A small LCS diff, only to produce ops for these tests. The app uses myersDiff. */
function lcsOps(a: string[], b: string[]): DocxOp[] {
  const n = a.length;
  const m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));

  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      t[i][j] =
        a[i] === b[j]
          ? t[i + 1][j + 1] + 1
          : Math.max(t[i + 1][j], t[i][j + 1]);
  const ops: DocxOp[] = [];
  let i = 0;
  let j = 0;

  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j])
      ops.push({ kind: "equal", a: i++, b: j++ });
    else if (j < m && (i === n || t[i][j + 1] >= t[i + 1][j]))
      ops.push({ kind: "insert", b: j++ });
    else ops.push({ kind: "delete", a: i++ });
  }

  return ops;
}

function doc(html: string): HTMLElement {
  const root = document.createElement("div");

  root.innerHTML = `<section class="docx"><article>${html}</article></section>`;
  document.body.appendChild(root);

  return root;
}

function compare(oldHtml: string, newHtml: string) {
  const oldRoot = doc(oldHtml);
  const newRoot = doc(newHtml);
  const oldUnits = extractUnits(oldRoot);
  const newUnits = extractUnits(newRoot);
  const ops = lcsOps(
    oldUnits.map((u) => u.key),
    newUnits.map((u) => u.key),
  );
  const marks = applyDocxOps(newRoot, oldUnits, newUnits, ops);

  /** The drawn document as "tag:text:mark" lines, top to bottom. */
  const layout = () =>
    Array.from(newRoot.querySelectorAll("article > p, tr")).map((el) => {
      const mark = el.classList.contains("diff-added")
        ? "+"
        : el.classList.contains("diff-removed")
          ? "-"
          : " ";

      const text =
        el.tagName === "TR"
          ? Array.from(
              (el as HTMLTableRowElement).cells,
              (c) => c.textContent,
            ).join(" ")
          : el.textContent;

      return `${mark}${el.tagName === "TR" ? "row" : "p"} ${text}`;
    });

  return { newRoot, marks, layout };
}

const table = (rows: string[][]) =>
  `<table><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

describe("applyDocxOps", () => {
  it("puts a changed exam back as a red row directly above the green row, in the same table", () => {
    const { newRoot, layout } = compare(
      `<p>Date sheet</p>` +
        table([
          ["Mon", "Math"],
          ["Tue", "Physics"],
          ["Wed", "Chem"],
        ]),
      `<p>Date sheet</p>` +
        table([
          ["Mon", "Math"],
          ["Thu", "Physics"],
          ["Wed", "Chem"],
        ]),
    );

    expect(layout()).toEqual([
      " p Date sheet",
      " row Mon Math",
      "-row Tue Physics",
      "+row Thu Physics",
      " row Wed Chem",
    ]);
    expect(newRoot.querySelectorAll("table")).toHaveLength(1);
  });

  it("shows two changed rows in a row as red, green, red, green", () => {
    const { layout } = compare(
      table([["a"], ["b"], ["c"], ["d"]]),
      table([["a"], ["B"], ["C"], ["d"]]),
    );

    expect(layout()).toEqual([
      " row a",
      "-row b",
      "+row B",
      "-row c",
      "+row C",
      " row d",
    ]);
  });

  it("puts a removed paragraph back at its old position", () => {
    const { layout } = compare(
      `<p>One</p><p>Two</p><p>Three</p>`,
      `<p>One</p><p>Three</p>`,
    );

    expect(layout()).toEqual([" p One", "-p Two", " p Three"]);
  });

  it("puts a removed last row at the end of its table", () => {
    const { layout } = compare(
      table([["a"], ["b"], ["c"]]) + `<p>after</p>`,
      table([["a"], ["b"]]) + `<p>after</p>`,
    );

    expect(layout()).toEqual([" row a", " row b", "-row c", " p after"]);
  });

  it("puts a whole removed table back as one table, not loose rows", () => {
    const { newRoot, layout } = compare(
      `<p>Before</p>` +
        table([
          ["x", "1"],
          ["y", "2"],
        ]) +
        `<p>After</p>`,
      `<p>Before</p><p>After</p>`,
    );

    expect(layout()).toEqual([" p Before", "-row x 1", "-row y 2", " p After"]);
    const tables = newRoot.querySelectorAll("table");

    expect(tables).toHaveLength(1);
    expect(tables[0].nextElementSibling?.textContent).toBe("After");
  });

  it("marks the first element of each run with data-change", () => {
    const { newRoot } = compare(
      `<p>a</p><p>b</p><p>c</p><p>d</p>`,
      `<p>a</p><p>B</p><p>C</p><p>d</p>`,
    );
    const marked = Array.from(newRoot.querySelectorAll("[data-change]")).map(
      (el) => `${el.getAttribute("data-change")} ${el.textContent}`,
    );

    expect(marked).toEqual(["removed b"]);
  });

  it("starts a new run after an unchanged unit", () => {
    const { newRoot } = compare(
      `<p>a</p><p>b</p><p>c</p><p>d</p><p>e</p>`,
      `<p>a</p><p>B</p><p>c</p><p>e</p><p>f</p>`,
    );
    const marked = Array.from(newRoot.querySelectorAll("[data-change]")).map(
      (el) => `${el.getAttribute("data-change")} ${el.textContent}`,
    );

    expect(marked).toEqual(["removed b", "removed d", "added f"]);
  });

  it("keeps removed paragraphs at the end of the document in their old order", () => {
    const { layout } = compare(
      `<p>One</p><p>Two</p><p>Three</p>`,
      `<p>One</p>`,
    );

    expect(layout()).toEqual([" p One", "-p Two", "-p Three"]);
  });

  it("keeps removed rows at the end of a table in their old order", () => {
    const { layout } = compare(
      table([["a"], ["b"], ["c"]]),
      table([["a"]]),
    );

    expect(layout()).toEqual([" row a", "-row b", "-row c"]);
  });

  it("puts every removed row above the added ones when their counts differ", () => {
    const { layout } = compare(
      table([["a"], ["x"], ["y"], ["d"]]),
      table([["a"], ["Y"], ["d"]]),
    );

    expect(layout()).toEqual([" row a", "-row x", "-row y", "+row Y", " row d"]);
  });

  it("keeps a merged cell over the rows it covered when a row is put back under it", () => {
    // docx-preview draws "Mon" merged over two rows as rowSpan 2 plus a hidden cell.
    const merged = (second: string) =>
      `<table><tbody>` +
      `<tr><td rowspan="2">Mon</td><td>Math</td></tr>` +
      `<tr><td style="display: none"></td><td>${second}</td></tr>` +
      `<tr><td>Tue</td><td>Chem</td></tr>` +
      `</tbody></table>`;
    const { newRoot, layout } = compare(merged("Physics"), merged("Stats"));

    expect(layout()).toEqual([
      " row Mon Math",
      "-row  Physics",
      "+row  Stats",
      " row Tue Chem",
    ]);
    const cells = Array.from(newRoot.querySelectorAll("tr"), (tr) =>
      Array.from(
        tr.cells,
        (c) => `${c.style.display === "none" ? "hidden" : c.rowSpan}`,
      ).join(","),
    );

    expect(cells).toEqual(["3,1", "hidden,1", "hidden,1", "1,1"]);
  });

  it("leaves no id from the old file on the page", () => {
    const { newRoot } = compare(
      `<p>Before</p><table id="t"><tbody><tr id="r"><td><p id="c">x</p></td></tr></tbody></table><p id="p">gone</p>`,
      `<p>Before</p>`,
    );

    expect(newRoot.querySelectorAll(".diff-removed")).toHaveLength(2);
    expect(newRoot.querySelector("[id]")).toBeNull();
  });

  it("changes nothing when both files match", () => {
    const { marks, newRoot } = compare(`<p>a</p>`, `<p>a</p>`);

    expect(marks).toHaveLength(0);
    expect(newRoot.querySelector("[data-change]")).toBeNull();
  });
});

describe("applyDocxOps with deletes listed before inserts", () => {
  it("still puts the red row above the green one", () => {
    const oldRoot = doc(table([["a"], ["old"], ["c"]]));
    const newRoot = doc(table([["a"], ["new"], ["c"]]));
    const ops: DocxOp[] = [
      { kind: "equal", a: 0, b: 0 },
      { kind: "delete", a: 1 },
      { kind: "insert", b: 1 },
      { kind: "equal", a: 2, b: 2 },
    ];

    applyDocxOps(newRoot, extractUnits(oldRoot), extractUnits(newRoot), ops);
    expect(
      Array.from(newRoot.querySelectorAll("tr"), (tr) => tr.textContent),
    ).toEqual(["a", "old", "new", "c"]);
  });
});
