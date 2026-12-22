// PDF adapter: reads a .pdf file with pdf.js and returns its lines of text in
// reading order, each with its page and its box on the page, so the engine can
// compare them and the PDF views know where to draw.

import type { DocUnit } from "@diff/engine";
import type { PDFDocumentProxy } from "pdfjs-dist";

/**
 * Where a PDF line sits: its page, counted from 1, and its box on that page in
 * CSS pixels at scale 1, measured from the top-left corner of the page.
 */
export interface PdfAnchor {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One line of text on a PDF page. */
export type PdfUnit = DocUnit<PdfAnchor>;

/** A piece of text on a page, already in top-left coordinates. */
export interface PlacedItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A line made by groupIntoLines: its text, key and the box around its items. */
export interface PlacedLine {
  text: string;
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Thrown when a PDF has no text at all, such as a scanned document. */
export class NoTextError extends Error {
  constructor(
    message = "This PDF has no text to compare. Scanned PDFs are not supported.",
  ) {
    super(message);
    this.name = "NoTextError";
  }
}

const centre = (item: PlacedItem) => item.y + item.height / 2;

/**
 * Groups the items of one page into lines. Items whose vertical centres are
 * within half an item height of each other form one line. Lines come top to
 * bottom and the items of a line left to right. A line's text is its items
 * joined with a space, its key is that text with runs of spaces collapsed,
 * and its box is the box around all its items. Lines with an empty key are
 * left out.
 */
export function groupIntoLines(items: PlacedItem[]): PlacedLine[] {
  const sorted = items
    .filter((item) => item.str.trim() !== "")
    .sort((p, q) => centre(p) - centre(q) || p.x - q.x);
  const groups: PlacedItem[][] = [];

  for (const item of sorted) {
    const current = groups[groups.length - 1];

    // Compare with the line's first item, so a line cannot drift downwards.
    if (
      current &&
      Math.abs(centre(item) - centre(current[0])) <= item.height / 2
    ) {
      current.push(item);
    } else {
      groups.push([item]);
    }
  }

  const lines: PlacedLine[] = [];

  for (const group of groups) {
    group.sort((p, q) => p.x - q.x);
    const text = group.map((item) => item.str).join(" ");
    const key = text.replace(/\s+/g, " ").trim();

    if (key === "") continue;
    const left = Math.min(...group.map((i) => i.x));
    const top = Math.min(...group.map((i) => i.y));
    const right = Math.max(...group.map((i) => i.x + i.width));
    const bottom = Math.max(...group.map((i) => i.y + i.height));

    lines.push({
      text,
      key,
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  }

  return lines;
}

let pdfjs: Promise<typeof import("pdfjs-dist")> | null = null;

/**
 * Loads pdf.js on first use, so the app's first screen does not wait for it,
 * and points it at its worker.
 */
export function pdfLib(): Promise<typeof import("pdfjs-dist")> {
  // Keep the renderer and worker on the same compatibility build. Older
  // Chrome versions lack Map.getOrInsertComputed, used during canvas drawing.
  pdfjs ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();

    return lib;
  });

  return pdfjs;
}

/**
 * Reads `file` and returns the pdf.js document and its lines on every page,
 * in reading order. Throws NoTextError when no page has any text.
 */
export async function loadPdf(
  file: Blob,
): Promise<{ doc: PDFDocumentProxy; units: PdfUnit[] }> {
  const lib = await pdfLib();
  const task = lib.getDocument({ data: await file.arrayBuffer() });
  const doc = await task.promise;
  const units: PdfUnit[] = [];

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items: PlacedItem[] = [];

    for (const item of content.items) {
      if (!("str" in item)) continue;
      // PDF coordinates start at the bottom-left; the viewport transform turns
      // them into top-left CSS pixels. transform[4..5] is then the left end of
      // the baseline, and the length of the (c, d) column is the font size.
      const [, , c, d, e, f] = lib.Util.transform(
        viewport.transform,
        item.transform,
      );
      const size = Math.hypot(c, d);

      items.push({
        str: item.str,
        x: e,
        // The box runs from one font size above the baseline to a fifth of
        // one below it, which covers capitals and descenders.
        y: f - size,
        width: item.width,
        height: size * 1.2,
      });
    }

    for (const line of groupIntoLines(items)) {
      units.push({
        key: line.key,
        text: line.text,
        anchor: {
          page: n,
          x: line.x,
          y: line.y,
          width: line.width,
          height: line.height,
        },
      });
    }
  }

  if (units.length === 0) {
    await task.destroy();
    throw new NoTextError();
  }

  return { doc, units };
}
