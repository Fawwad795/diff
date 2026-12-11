import type { PageSlice } from "./PdfPage";
import type { PDFPageProxy } from "pdfjs-dist";

/** A whole page as one slice. */
export function wholePage(page: PDFPageProxy): PageSlice[] {
  return [{ page, fromY: 0, toY: page.getViewport({ scale: 1 }).height }];
}
