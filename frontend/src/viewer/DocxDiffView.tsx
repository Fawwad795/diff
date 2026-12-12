import type { DiffResult } from "./navigation";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DiffTooLargeError, myersDiff } from "@diff/engine";

import { applyDocxOps, type Mark } from "./docxInline";
import { Gutter } from "./Gutter";

import { extractUnits, loadDocx } from "@/adapters/docx";
import { ErrorMessage } from "@/app/ErrorMessage";
import { Loading, NoChanges } from "@/app/Status";

export interface DocxDiffViewProps {
  oldFile: File;
  newFile: File;
  /** Called once the diff is done, so the summary and navigation can show it. */
  onResult?: (result: DiffResult) => void;
}

type Status =
  | { kind: "loading" }
  | { kind: "ready"; edits: number }
  | { kind: "error"; message: string };

interface GutterSign {
  top: number;
  height: number;
  kind: Mark["kind"];
}

/**
 * Draws the new Word file with its changes shaded: added paragraphs and rows
 * in green, removed ones put back in red where they were, and + / - signs in
 * a gutter on the left.
 */
export function DocxDiffView({
  oldFile,
  newFile,
  onResult,
}: DocxDiffViewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const shown = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLDivElement>(null);
  const marks = useRef<Mark[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [signs, setSigns] = useState<GutterSign[]>([]);
  // Kept in a ref so a new callback from the parent does not redraw the files.
  const report = useRef(onResult);

  report.current = onResult;

  useEffect(() => {
    let cancelled = false;
    const newRoot = shown.current!;
    const oldRoot = hidden.current!;

    setStatus({ kind: "loading" });
    setSigns([]);
    marks.current = [];
    (async () => {
      try {
        // The old file gets its own class names, so its styles do not restyle
        // the new file. Its copied parts keep them and still look as they did.
        await Promise.all([
          loadDocx(oldFile, oldRoot, "docx-old"),
          loadDocx(newFile, newRoot),
        ]);
        if (cancelled) return;
        const oldUnits = extractUnits(oldRoot);
        const newUnits = extractUnits(newRoot);
        const start = performance.now();
        const ops = myersDiff(
          oldUnits.map((u) => u.key),
          newUnits.map((u) => u.key),
        );
        const elapsedMs = performance.now() - start;

        marks.current = applyDocxOps(newRoot, oldUnits, newUnits, ops);
        setStatus({ kind: "ready", edits: marks.current.length });
        report.current?.({ ops, elapsedMs });
      } catch (err) {
        if (cancelled) return;
        // Leave no half-drawn document under the message.
        newRoot.innerHTML = "";
        oldRoot.innerHTML = "";
        setStatus({
          kind: "error",
          message:
            err instanceof DiffTooLargeError
              ? "These two files are too different to compare. Try two versions of the same document."
              : `Could not read the Word files: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [oldFile, newFile]);

  // Word pages keep their printed width, which is wider than a phone or a
  // narrow window. Shrink them to fit the box, as PDF pages are, so nothing is
  // cut off at the right. Runs before the signs are measured.
  useLayoutEffect(() => {
    const root = shown.current;

    if (status.kind !== "ready" || !root) return;
    const fit = () => {
      const wrapper = root.querySelector<HTMLElement>(".docx-wrapper");

      if (!wrapper) return;
      wrapper.style.zoom = "";
      const pages = wrapper.querySelectorAll<HTMLElement>("section.docx");
      const widest = Math.max(
        0,
        ...Array.from(pages, (page) => page.getBoundingClientRect().width),
      );
      const style = getComputedStyle(root);
      const room =
        root.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);

      if (widest > room && room > 0) {
        wrapper.style.zoom = String(room / widest);
      }
    };

    fit();
    window.addEventListener("resize", fit);

    return () => window.removeEventListener("resize", fit);
  }, [status]);

  // Place one sign beside each shaded element, measured on screen, and
  // measure again whenever the window or the document changes size.
  useLayoutEffect(() => {
    if (status.kind !== "ready" || !frame.current) return;
    const measure = () => {
      const base = frame.current!.getBoundingClientRect().top;

      setSigns(
        marks.current.map(({ el, kind }) => {
          const box = el.getBoundingClientRect();

          return { top: box.top - base, height: box.height, kind };
        }),
      );
    };

    measure();
    const observer = new ResizeObserver(measure);

    observer.observe(frame.current);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [status]);

  return (
    <div className="flex flex-col gap-4">
      {status.kind === "loading" && <Loading>Reading the Word files…</Loading>}
      {status.kind === "error" && <ErrorMessage>{status.message}</ErrorMessage>}
      {status.kind === "ready" && status.edits === 0 && <NoChanges />}

      <div ref={frame} className="docx-diff relative pl-8">
        <div className="absolute inset-y-0 left-0 w-8">
          {signs.map((sign, i) => (
            <span
              key={i}
              className="docx-gutter-sign"
              style={{ top: sign.top, height: sign.height }}
            >
              <Gutter kind={sign.kind} />
            </span>
          ))}
        </div>
        {/* The page stays white in dark mode, so its shading stays light.
            Anything still too wide, such as a very wide table, scrolls
            sideways inside this box. */}
        <div ref={shown} className="diff-paper overflow-x-auto p-2" />
      </div>

      {/* The old file is drawn here only so that removed parts can be copied. */}
      <div ref={hidden} aria-hidden hidden />
    </div>
  );
}
