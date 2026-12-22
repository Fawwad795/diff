import { readFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { splitLines } from "../src/adapters/text";
import { contract } from "../src/present/Contracts";
import { compareUnits } from "../src/viewer/navigation";
import { buildRows, splitByMarks } from "../src/viewer/textRows";

it("shows exactly three navigable replacements in the presentation contracts", () => {
  const old = splitLines(contract(0));
  const revised = splitLines(contract(1));
  const { ops } = compareUnits(old, revised);
  const edits = buildRows(old, revised, ops).filter((r) => r.kind !== "equal");
  expect(edits.map((r) => r.startsRun)).toEqual([
    true,
    false,
    true,
    false,
    true,
    false,
  ]);
  expect(
    edits.map((row) =>
      splitByMarks(row.text, row.marks!)
        .filter((piece) => piece.marked)
        .map((piece) => piece.text)
        .join(""),
    ),
  ).toEqual(["250,000", "225,000", "25", "15", "30", "90"]);
});

it("compares the three changed lines in the bundled PDF agreements", async () => {
  async function lines(name: string, version: number) {
    const bytes = await readFile(
      new URL("../src/present/" + name + ".pdf", import.meta.url),
    );
    const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
    try {
      const doc = await task.promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.flatMap((item) =>
        "str" in item && item.str.trim() ? [item.str] : [],
      );
      expect(text.join(" ").replace(/0[123] /g, "")).toContain(
        contract(version).split("\n").join(" "),
      );
      return splitLines(text.join("\n"));
    } finally {
      await task.destroy();
    }
  }
  const result = compareUnits(
    await lines("Original", 0),
    await lines("Revised", 1),
  );
  expect(result.changes.map((c) => c.text.match(/[\d,]+\d/)?.[0])).toEqual([
    "250,000",
    "225,000",
    "25",
    "15",
    "30",
    "90",
  ]);
});
