import type { DiffResult } from "./navigation";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

import { useEffect, useMemo, useRef, useState } from "react";
import { DiffTooLargeError, MAX_EDITS, myersDiff, type Op } from "@diff/engine";

import { PdfPage, type PageBand, type PageSlice } from "./PdfPage";
import { byPage, changedLines } from "./pdfBands";

import { loadPdf, NoTextError, type PdfUnit } from "@/adapters/pdf";
import { ErrorMessage } from "@/app/ErrorMessage";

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

/** A whole page as one slice. */
export function wholePage(page: PDFPageProxy): PageSlice[] {
  return [{ page, fromY: 0, toY: page.getViewport({ scale: 1 }).height }];
}

/**
 * Compares two PDFs and draws the new one page by page as it was designed,
 * with added lines shaded green and `+` in the gutter.
 */
export function PdfDiffView({ oldFile, newFile, onResult }: PdfDiffViewProps) {
  const [state, setState] = useState<State>({ status: "loading" });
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
        const [oldPdf, newPdf] = await Promise.all([
          open(oldFile),
          open(newFile),
        ]);

        opened.push(oldPdf, newPdf);
        if (cancelled) return;
        const start = performance.now();
        const ops = myersDiff(
          oldPdf.units.map((u) => u.key),
          newPdf.units.map((u) => u.key),
        );
        const elapsedMs = performance.now() - start;

        setState({ status: "done", old: oldPdf, new: newPdf, ops });
        report.current?.({ ops, elapsedMs });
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

  return (
    <div ref={frame} className="flex flex-col gap-4">
      {state.status === "loading" && (
        <p aria-live="polite" className="text-sm text-muted">
          Reading the PDF files…
        </p>
      )}
      {state.status === "error" && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.status === "done" && width > 0 && (
        <InlinePages newPdf={state.new} ops={state.ops} width={width} />
      )}
    </div>
  );
}

interface PagesProps {
  newPdf: OpenedPdf;
  ops: Op[];
  width: number;
}

/** The new file's pages, with every added line shaded. */
function InlinePages({ newPdf, ops, width }: PagesProps) {
  const pages = useMemo(() => {
    const added = byPage(changedLines(ops, newPdf.units, "added"));

    return newPdf.pages.map((page, i) => ({
      slices: wholePage(page),
      bands: (added.get(i + 1) ?? []).map(
        ({ top, height, kind, first }): PageBand => ({
          top,
          height,
          kind,
          first,
        }),
      ),
    }));
  }, [newPdf, ops]);
  const unchanged = ops.every((op) => op.kind === "equal");

  return (
    <>
      {unchanged && (
        <p className="text-sm text-muted" role="status">
          No changes
        </p>
      )}
      <div className="diff-paper flex flex-col items-center gap-4">
        {pages.map((page, i) => (
          <PdfPage
            key={i}
            bands={page.bands}
            label={`Page ${i + 1}`}
            slices={page.slices}
            width={width}
          />
        ))}
      </div>
    </>
  );
}
