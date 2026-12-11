import type { OpenedPdf } from "./PdfDiffView";
import type { Op } from "@diff/engine";

import { useMemo } from "react";

import { PdfPage, type PageBand } from "./PdfPage";
import { byPage, changedLines, type LineBand } from "./pdfBands";
import { wholePage } from "./pageSlices";

interface PdfSideBySideProps {
  oldPdf: OpenedPdf;
  newPdf: OpenedPdf;
  ops: Op[];
  /** The width of one page in CSS pixels. */
  width: number;
}

const toBand = ({ top, height, kind, first }: LineBand): PageBand => ({
  top,
  height,
  kind,
  first,
});

/**
 * The old pages on the left with removed lines shaded red, and the new pages
 * on the right with added lines shaded green. Row n holds old page n and new
 * page n; a file with fewer pages leaves its cell empty. No page is cut, so
 * this works for any layout, two-column pages included.
 */
export function PdfSideBySide({
  oldPdf,
  newPdf,
  ops,
  width,
}: PdfSideBySideProps) {
  const rows = useMemo(() => {
    const removed = byPage(changedLines(ops, oldPdf.units, "removed"));
    const added = byPage(changedLines(ops, newPdf.units, "added"));
    const count = Math.max(oldPdf.pages.length, newPdf.pages.length);

    return Array.from({ length: count }, (_, i) => {
      const oldPage = oldPdf.pages[i];
      const newPage = newPdf.pages[i];

      return {
        old: oldPage && {
          slices: wholePage(oldPage),
          bands: (removed.get(i + 1) ?? []).map(toBand),
        },
        new: newPage && {
          slices: wholePage(newPage),
          bands: (added.get(i + 1) ?? []).map(toBand),
        },
      };
    });
  }, [oldPdf, newPdf, ops]);

  return (
    <div className="diff-paper grid grid-cols-2 gap-x-4 gap-y-4">
      <p className="text-sm text-muted">Old</p>
      <p className="text-sm text-muted">New</p>
      {rows.map((row, i) => [
        <div key={`old-${i}`}>
          {row.old && (
            <PdfPage
              bands={row.old.bands}
              label={`Old page ${i + 1}`}
              slices={row.old.slices}
              width={width}
            />
          )}
        </div>,
        <div key={`new-${i}`}>
          {row.new && (
            <PdfPage
              bands={row.new.bands}
              label={`New page ${i + 1}`}
              slices={row.new.slices}
              width={width}
            />
          )}
        </div>,
      ])}
    </div>
  );
}
