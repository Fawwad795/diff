// Pure helpers behind the PDF views: which lines of which page to shade.

import type { Op } from "@diff/engine";
import type { PdfUnit } from "@/adapters/pdf";

/** A line to shade on one page, in page units at scale 1. */
export interface LineBand {
  page: number;
  top: number;
  height: number;
  kind: "added" | "removed";
  /** True for the first line of a run of changes. */
  first: boolean;
  text?: string;
}

/**
 * The lines to shade on one side: inserted lines of the new file
 * (`kind = "added"`) or deleted lines of the old file (`kind = "removed"`).
 * A run is a stretch of consecutive ops of that kind; its first line is
 * marked `first`.
 */
export function changedLines(
  ops: Op[],
  units: PdfUnit[],
  kind: "added" | "removed",
): LineBand[] {
  const want = kind === "added" ? "insert" : "delete";
  const bands: LineBand[] = [];
  let previous: Op["kind"] | null = null;

  for (const op of ops) {
    if (op.kind === want) {
      const unit = units[op.kind === "insert" ? op.b : (op as { a: number }).a];

      bands.push({
        page: unit.anchor.page,
        top: unit.anchor.y,
        height: unit.anchor.height,
        kind,
        text: unit.text,
        first: previous !== want,
      });
    }
    // An insert between two deletes, or the other way round, does not break
    // the run on either side: a replaced block shows as one run on each side.
    if (op.kind === "equal" || op.kind === want) previous = op.kind;
  }

  return bands;
}

/** Groups bands by page number. */
export function byPage(bands: LineBand[]): Map<number, LineBand[]> {
  const pages = new Map<number, LineBand[]>();

  for (const band of bands) {
    const list = pages.get(band.page) ?? [];

    list.push(band);
    pages.set(band.page, list);
  }

  return pages;
}
