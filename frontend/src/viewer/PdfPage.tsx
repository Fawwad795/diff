import type { PDFPageProxy } from "pdfjs-dist";

import { useEffect, useRef, useState } from "react";

import { Gutter } from "./Gutter";

/**
 * A horizontal slice of a PDF page, from `fromY` to `toY` in page units
 * (CSS pixels at scale 1). A drawn page is a list of slices stacked top to
 * bottom; a page drawn whole is one slice from 0 to its height.
 */
export interface PageSlice {
  page: PDFPageProxy;
  fromY: number;
  toY: number;
}

/**
 * A shaded line on the drawn page. `top` and `height` are in page units,
 * measured from the top of the drawn page (after any slices above it).
 * `first` marks the first line of a run of changes, which carries
 * `data-change` so next and previous can find it.
 */
export interface PageBand {
  top: number;
  height: number;
  kind: "added" | "removed";
  first: boolean;
  text?: string;
}

/** A stretch of the drawn page, in page units from its top. */
export interface PageRange {
  top: number;
  height: number;
}

interface PdfPageProps {
  slices: PageSlice[];
  bands: PageBand[];
  /** Bands cut from the old file, which get a red overlay across their full height. */
  removed?: PageRange[];
  /** The drawn width in CSS pixels. */
  width: number;
  /** A label for screen readers, such as "New page 2". */
  label: string;
}

/** How far outside the visible area a page is still drawn, in CSS pixels. */
const NEAR = "1200px 0px";

/** Draws `page` on a new canvas at `scale`, sharp on high-density screens. */
async function drawPage(
  page: PDFPageProxy,
  scale: number,
  ratio: number,
  signal: { cancelled: boolean },
): Promise<HTMLCanvasElement | null> {
  const viewport = page.getViewport({ scale: scale * ratio });
  const canvas = document.createElement("canvas");

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const task = page.render({ canvas, viewport });

  try {
    await task.promise;
  } catch {
    // Cancelled or failed: the page keeps its size and stays blank.
    return null;
  }

  return signal.cancelled ? null : canvas;
}

/**
 * One drawn PDF page: its slices stacked top to bottom, the shaded bands laid
 * over them as HTML elements, and a `+` or `-` in a gutter on the left.
 * The page is only drawn while it is near the visible area; further away it
 * keeps its size but holds no canvas.
 */
export function PdfPage({
  slices,
  bands,
  removed = [],
  width,
  label,
}: PdfPageProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [near, setNear] = useState(false);
  const scale = slices.length
    ? width / slices[0].page.getViewport({ scale: 1 }).width
    : 1;
  const heights = slices.map((s) => (s.toY - s.fromY) * scale);
  const total = heights.reduce((sum, h) => sum + h, 0);

  useEffect(() => {
    const el = box.current;

    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: NEAR },
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const signal = { cancelled: false };
    const ratio = window.devicePixelRatio || 1;

    (async () => {
      // Draw each page once, then copy every slice out of it.
      const drawn = new Map<PDFPageProxy, HTMLCanvasElement | null>();

      for (const slice of slices) {
        if (!drawn.has(slice.page)) {
          drawn.set(
            slice.page,
            await drawPage(slice.page, scale, ratio, signal),
          );
        }
        if (signal.cancelled) return;
      }
      slices.forEach((slice, i) => {
        const source = drawn.get(slice.page);
        const target = canvases.current[i];

        if (!source || !target) return;
        const top = Math.round(slice.fromY * scale * ratio);
        const height = Math.max(1, Math.round(heights[i] * ratio));

        target.width = source.width;
        target.height = height;
        target
          .getContext("2d")
          ?.drawImage(
            source,
            0,
            top,
            source.width,
            height,
            0,
            0,
            source.width,
            height,
          );
      });
    })();

    return () => {
      signal.cancelled = true;
    };
  }, [near, slices, scale]);

  return (
    <div className="flex">
      <div aria-hidden className="relative w-8 shrink-0">
        {bands.map((band, i) => (
          <span
            key={i}
            className="pdf-gutter-sign"
            style={{ top: band.top * scale, height: band.height * scale }}
          >
            <Gutter kind={band.kind} />
          </span>
        ))}
      </div>
      <div
        ref={box}
        aria-label={label}
        className="pdf-page"
        role="img"
        style={{ width, height: total }}
      >
        {near &&
          slices.map((_, i) => (
            <canvas
              key={i}
              ref={(el) => {
                canvases.current[i] = el;
              }}
              style={{ width, height: heights[i] }}
            />
          ))}
        {removed.map((range, i) => (
          <div
            key={`old-${i}`}
            className="pdf-band pdf-band-removed"
            style={{ top: range.top * scale, height: range.height * scale }}
          />
        ))}
        {bands.map((band, i) => (
          <div
            key={i}
            className={
              // Inside an old band the overlay already shades the line.
              band.kind === "removed" && removed.length > 0
                ? "pdf-band"
                : `pdf-band pdf-band-${band.kind}`
            }
            data-change={band.first ? band.kind : undefined}
            data-edit={band.kind}
            data-preview={band.text?.slice(0, 240)}
            style={{ top: band.top * scale, height: band.height * scale }}
          />
        ))}
      </div>
    </div>
  );
}
