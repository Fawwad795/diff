import type { DiffResult } from "./navigation";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

import { useEffect, useMemo, useRef, useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { DiffTooLargeError, MAX_EDITS, type Op } from "@diff/engine";

import { compareUnits } from "./navigation";
import {
  PdfPage,
  type PageBand,
  type PageRange,
  type PageSlice,
} from "./PdfPage";
import { placeBands, planPage } from "./pdfStitch";
import { PdfSideBySide } from "./PdfSideBySide";

import { loadPdf, NoTextError, type PdfUnit } from "@/adapters/pdf";
import { ErrorMessage } from "@/app/ErrorMessage";
import { Loading, NoChanges } from "@/app/Status";

export interface PdfDiffViewProps {
  oldFile: File;
  newFile: File;
  /** Called once the diff is done, so the summary and navigation can show it. */
  onResult?: (result: DiffResult) => void;
}

/** One opened PDF: the document, its pages and its lines. */
export interface OpenedPdf {
  doc: PDFDocumentProxy;
  pages: PDFPageProxy[];
  units: PdfUnit[];
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; old: OpenedPdf; new: OpenedPdf; ops: Op[] };

export type PdfMode = "inline" | "side-by-side" | "slider";

/** The space between the two columns of side-by-side mode, in CSS pixels. */
const COLUMN_GAP = 16;

/** The widest a page is drawn, in CSS pixels. */
export const MAX_PAGE_WIDTH = 900;
/** The width of the gutter left of each page, in CSS pixels (Tailwind w-8). */
export const GUTTER_WIDTH = 32;

const TOO_LARGE = `These PDFs are too different to compare: more than ${MAX_EDITS.toLocaleString("en-US")} lines changed.`;

async function open(file: File): Promise<OpenedPdf> {
  const { doc, units } = await loadPdf(file);
  const pages: PDFPageProxy[] = [];

  for (let n = 1; n <= doc.numPages; n++) pages.push(await doc.getPage(n));

  return { doc, pages, units };
}

function messageFor(error: unknown): string {
  if (error instanceof NoTextError) {
    return "One of these PDFs has no text to compare. Scanned PDFs are not supported.";
  }
  if (error instanceof DiffTooLargeError) return TOO_LARGE;

  return `Could not read the PDF files: ${error instanceof Error ? error.message : String(error)}`;
}

/** Tracks the width of an element. */
export function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;

    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, [ref]);

  return width;
}

/**
 * Compares two PDFs and draws the new one page by page as it was designed,
 * with added lines shaded green and `+` in the gutter.
 */
export function PdfDiffView({ oldFile, newFile, onResult }: PdfDiffViewProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  // Inline by default; side by side is the fallback for two-column pages.
  const [mode, setMode] = useState<PdfMode>("inline");
  const frame = useRef<HTMLDivElement>(null);
  const frameWidth = useWidth(frame);
  const report = useRef(onResult);

  report.current = onResult;

  useEffect(() => {
    let cancelled = false;
    const opened: OpenedPdf[] = [];

    setState({ status: "loading" });
    (async () => {
      try {
        const [oldPdf, newPdf] = await Promise.all(
          [oldFile, newFile].map(async (file) => {
            const pdf = await open(file);

            if (cancelled) await pdf.doc.loadingTask.destroy();
            else opened.push(pdf);

            return pdf;
          }),
        );

        if (cancelled) return;
        const result = compareUnits(oldPdf.units, newPdf.units);
        const { ops } = result;

        setState({ status: "done", old: oldPdf, new: newPdf, ops });
        report.current?.(result);
      } catch (error) {
        if (cancelled) return;
        setState({ status: "error", message: messageFor(error) });
      }
    })();

    return () => {
      cancelled = true;
      for (const pdf of opened) pdf.doc.loadingTask.destroy();
    };
  }, [oldFile, newFile]);

  const width = Math.min(
    MAX_PAGE_WIDTH,
    Math.max(0, frameWidth - GUTTER_WIDTH),
  );
  const halfWidth = Math.min(
    MAX_PAGE_WIDTH,
    Math.max(0, (frameWidth - COLUMN_GAP) / 2 - GUTTER_WIDTH),
  );
  const done = state.status === "done" ? state : null;

  return (
    <div ref={frame} className="flex flex-col gap-4">
      {state.status === "loading" && <Loading>Reading the PDF files…</Loading>}
      {state.status === "error" && <ErrorMessage>{state.message}</ErrorMessage>}
      {done && (
        <ToggleButtonGroup
          disallowEmptySelection
          aria-label="How to show the PDFs"
          selectedKeys={[mode]}
          selectionMode="single"
          size="sm"
          onSelectionChange={(keys) => {
            const [key] = [...keys];

            if (key) setMode(key as PdfMode);
          }}
        >
          <ToggleButton id="inline">Inline</ToggleButton>
          <ToggleButton id="side-by-side">Side by side</ToggleButton>
          <ToggleButton id="slider">Slider</ToggleButton>
        </ToggleButtonGroup>
      )}
      {done && done.ops.every((op) => op.kind === "equal") && <NoChanges />}
      {done && mode === "inline" && width > 0 && (
        <InlinePages
          newPdf={done.new}
          oldPdf={done.old}
          ops={done.ops}
          width={width}
        />
      )}
      {done && mode !== "inline" && halfWidth > 0 && (
        <PdfSideBySide
          newPdf={done.new}
          oldPdf={done.old}
          ops={done.ops}
          slider={mode === "slider"}
          width={mode === "slider" ? width : halfWidth}
        />
      )}
    </div>
  );
}

interface PagesProps {
  oldPdf: OpenedPdf;
  newPdf: OpenedPdf;
  ops: Op[];
  width: number;
}

/**
 * The new file's pages with every added line shaded, and every removed run of
 * lines cut from the old page and stitched in, in red, where it used to be.
 */
function InlinePages({ oldPdf, newPdf, ops, width }: PagesProps) {
  const pages = useMemo(
    () =>
      newPdf.pages.map((page, i) => {
        const pageHeight = page.getViewport({ scale: 1 }).height;
        const plan = planPage(
          i + 1,
          pageHeight,
          ops,
          oldPdf.units,
          newPdf.units,
        );
        const slices: PageSlice[] = plan.map((segment) =>
          segment.kind === "new"
            ? { page, fromY: segment.fromY, toY: segment.toY }
            : {
                page: oldPdf.pages[segment.page - 1],
                fromY: segment.fromY,
                toY: segment.toY,
              },
        );
        const bands: PageBand[] = placeBands(
          i + 1,
          plan,
          ops,
          oldPdf.units,
          newPdf.units,
        );
        const removed: PageRange[] = [];
        let top = 0;

        for (const segment of plan) {
          const height = segment.toY - segment.fromY;

          if (segment.kind === "old") removed.push({ top, height });
          top += height;
        }

        return { slices, bands, removed };
      }),
    [oldPdf, newPdf, ops],
  );

  return (
    <div className="diff-paper flex flex-col items-center gap-4">
      {pages.map((page, i) => (
        <PdfPage
          key={i}
          bands={page.bands}
          label={`Page ${i + 1}`}
          removed={page.removed}
          slices={page.slices}
          width={width}
        />
      ))}
    </div>
  );
}
