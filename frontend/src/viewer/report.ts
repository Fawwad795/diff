import type { ChosenFiles } from "@/app/UploadPanel";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { countChanges, type DiffResult } from "./navigation";

export async function makeReport(files: ChosenFiles, result: DiffResult) {
  const pdf = await PDFDocument.create();

  pdf.setTitle("Diff | Change report");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.11, 0.15, 0.26);
  const blue = rgb(0.24, 0.32, 0.85);
  const { added, removed } = countChanges(result.ops);

  function createPage() {
    const page = pdf.addPage([595, 842]);

    page.drawText("Diff   /   Change report", {
      x: 36,
      y: 789,
      font: bold,
      size: 19,
      color: blue,
    });
    page.drawText("Page " + pdf.getPageCount(), {
      x: 510,
      y: 789,
      font: regular,
      size: 10,
      color: ink,
    });
    page.drawText(
      "+" +
        added +
        " added     -" +
        removed +
        " removed     |     Myers diff     |     " +
        (files.kind === "docx"
          ? "Paragraphs and table rows"
          : files.kind === "pdf"
            ? "Extracted PDF lines"
            : "Text lines"),
      { x: 36, y: 762, font: bold, size: 11, color: ink },
    );

    return page;
  }
  let page = createPage(),
    y = 731;
  // Keep Latin text selectable. Use the browser's shaping and fallback fonts for other scripts.
  const canvas = document.createElement("canvas");

  canvas.width = 1350;
  canvas.height = 60;
  const ctx = canvas.getContext("2d")!;

  ctx.scale(3, 3);
  ctx.font = "11px sans-serif";
  async function row(label: string, text: string, kind?: "insert" | "delete") {
    const plus = kind === "insert";
    const color = kind
      ? plus
        ? rgb(0.04, 0.42, 0.26)
        : rgb(0.7, 0.1, 0.18)
      : blue;
    let first = true;

    async function draw(line: string) {
      if (y < 48) {
        page = createPage();
        y = 731;
      }
      if (kind)
        page.drawRectangle({
          x: 36,
          y: y - 6,
          width: 523,
          height: 21,
          color: plus ? rgb(0.9, 0.98, 0.94) : rgb(1, 0.93, 0.94),
        });
      if (first)
        page.drawText(label, { x: 44, y, font: bold, size: 10, color });
      first = false;
      if (/^[ -~]*$/.test(line))
        page.drawText(line, { x: 111, y, font: regular, size: 11, color: ink });
      else {
        ctx.clearRect(0, 0, 450, 20);
        ctx.fillStyle = "#1c2642";
        ctx.fillText(line, 0, 14, 440);
        const image = await pdf.embedPng(canvas.toDataURL());

        page.drawImage(image, { x: 111, y: y - 6, width: 450, height: 20 });
      }
      y -= 21;
    }
    for (const paragraph of text.replace(/\t/g, "    ").split(/\r?\n/)) {
      let line = "",
        width = 0;

      for (const char of paragraph) {
        const w = /^[ -~]$/.test(char)
          ? regular.widthOfTextAtSize(char, 11)
          : ctx.measureText(char).width;

        if (width + w > 436 && line) {
          await draw(line);
          line = "";
          width = 0;
        }
        line += char;
        width += w;
      }
      await draw(line);
    }
    y -= 2;
  }
  await row("Original", files.oldFile.name);
  await row("Revised", files.newFile.name);
  y -= 10;
  if (!result.changes.length) await row("Result", "No changes detected.");
  for (const change of result.changes) {
    await row(
      (change.kind === "insert" ? "+ New " : "- Old ") + change.position,
      change.text,
      change.kind,
    );
  }

  return pdf.save();
}
