import type { OpenedPdf } from "./PdfDiffView";
import type { Op } from "@diff/engine";

import { Button } from "@heroui/react";
import { ChevronsLeftRight, Plus, Minus } from "lucide-react";
import { useMemo, useState, useRef, useEffect } from "react";

import { PdfPage } from "./PdfPage";
import { byPage, changedLines } from "./pdfBands";
import { wholePage } from "./pageSlices";

interface PdfSideBySideProps {
  oldPdf: OpenedPdf;
  newPdf: OpenedPdf;
  ops: Op[];
  /** The width of one page in CSS pixels. */
  width: number;
  slider: boolean;
}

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
  slider,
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
          bands: removed.get(i + 1) ?? [],
        },
        new: newPage && {
          slices: wholePage(newPage),
          bands: added.get(i + 1) ?? [],
        },
      };
    });
  }, [oldPdf, newPdf, ops]);

  if (slider) return <Slider rows={rows} width={width} />;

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

type Sheet = {
  slices: ReturnType<typeof wholePage>;
  bands: ReturnType<typeof changedLines>;
};
function Slider({
  rows,
  width,
}: {
  rows: { old?: Sheet; new?: Sheet }[];
  width: number;
}) {
  const [split, setSplit] = useState(50);
  const [zoom, setZoom] = useState(100);
  const root = useRef<HTMLDivElement>(null);
  const size = Math.round((width * zoom) / 100);

  useEffect(() => {
    const el = root.current!;
    const reveal = (event: Event) => {
      const added = (event.target as HTMLElement).dataset.edit === "added";

      setSplit((value) => (added ? Math.min(value, 35) : Math.max(value, 65)));
    };

    el.addEventListener("reveal-change", reveal);

    return () => el.removeEventListener("reveal-change", reveal);
  }, []);

  return (
    <div ref={root}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>Original ← Drag to reveal → Revised</span>
        <div className="flex items-center gap-1">
          <Button
            isIconOnly
            aria-label="Zoom out"
            isDisabled={zoom <= 50}
            size="sm"
            variant="tertiary"
            onPress={() => setZoom(zoom - 25)}
          >
            <Minus size={14} />
          </Button>
          <Button
            aria-label="Reset slider and zoom"
            size="sm"
            variant="ghost"
            onPress={() => {
              setZoom(100);
              setSplit(50);
            }}
          >
            {zoom}%
          </Button>
          <Button
            isIconOnly
            aria-label="Zoom in"
            isDisabled={zoom >= 200}
            size="sm"
            variant="tertiary"
            onPress={() => setZoom(zoom + 25)}
          >
            <Plus size={14} />
          </Button>
        </div>
      </div>
      <div className="diff-paper overflow-x-auto pb-3">
        <div
          className="mx-auto grid gap-5"
          style={{ width: size, "--split": split + "%" } as React.CSSProperties}
        >
          {rows.map((row, i) => (
            <div key={i} className="wipe">
              {([row.old, row.new] as const).map((sheet, j) => (
                <div key={j} className={j ? "wipe-new" : "wipe-old"}>
                  {sheet ? (
                    <PdfPage
                      bands={sheet.bands}
                      label={(j ? "Revised" : "Original") + " page " + (i + 1)}
                      slices={sheet.slices}
                      width={size}
                    />
                  ) : (
                    <p className="p-4 text-center text-sm text-muted">
                      No {j ? "revised" : "original"} page {i + 1}
                    </p>
                  )}
                </div>
              ))}
              <div className="wipe-line">
                <ChevronsLeftRight size={20} />
              </div>
              <input
                aria-label={"Reveal original on page " + (i + 1)}
                aria-valuetext={
                  split + "% original, " + (100 - split) + "% revised"
                }
                max="100"
                min="0"
                type="range"
                value={split}
                onChange={(e) => setSplit(+e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
