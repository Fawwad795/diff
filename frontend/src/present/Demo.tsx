import { useLayoutEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";

import { clauses } from "./Contracts";
import original from "./Original.pdf?inline";
import revised from "./Revised.pdf?inline";

import { FileTypeIcon, UploadPanel } from "@/app/UploadPanel";
import { PdfDiffView } from "@/viewer/PdfDiffView";
import {
  countChanges,
  findChanges,
  type DiffResult,
} from "@/viewer/navigation";

// Vite embeds both PDFs in the presentation chunk, including on GitHub Pages.
function pdfFile(dataUrl: string, name: string) {
  const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), (c) =>
    c.charCodeAt(0),
  );

  return new File([bytes], name, { type: "application/pdf" });
}
const files = {
  kind: "pdf" as const,
  oldFile: pdfFile(original, "Original.pdf"),
  newFile: pdfFile(revised, "Revised.pdf"),
};

export function Demo({ step: s }: { step: number }) {
  if (s <= 1)
    return (
      <div key={s} inert className="sample rise">
        <UploadPanel
          ref={null}
          initialFiles={s === 1 ? files : undefined}
          onCompare={() => {}}
        />
      </div>
    );
  if (s <= 6) return <Comparison step={s} />;

  return (
    <>
      <h1>Meet Diff</h1>
      <div className="formats">
        {(["pdf", "docx", "text"] as const).map((kind, i) => (
          <div
            key={kind}
            className="rise"
            style={{ animationDelay: i * 120 + "ms" }}
          >
            <FileTypeIcon kind={kind} size={96} />
            {["PDF", "Word (.docx)", "Text (.txt)"][i]}
          </div>
        ))}
      </div>
      <h2>Compare text in the layout of your PDF or Word file.</h2>
      <p className="privacy">
        {s === 8 && (
          <span className="rise green">
            <LockKeyhole />
            Files stay in your browser.
          </span>
        )}
      </p>
    </>
  );
}
function Comparison({ step: s }: { step: number }) {
  const [result, report] = useState<DiffResult | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const index = s - 4;

  useLayoutEffect(() => {
    const view = root.current!;

    if (!result) return;
    // Each replacement has two PDF bands. Navigate by the removed line
    // and centre the old and new lines together after rendering or resizing.
    const align = () => {
      const removed = findChanges(view).filter(
        (el) => el.dataset.edit === "removed",
      );
      const target = removed[Math.max(0, index)];
      const added = target?.nextElementSibling;

      if (!target || !(added instanceof HTMLElement)) return;
      const first = target.getBoundingClientRect();
      const last = added.getBoundingClientRect();
      const center =
        view.scrollTop +
        (first.top + last.bottom) / 2 -
        view.getBoundingClientRect().top -
        view.clientHeight / 2;

      view.scrollTo({
        top: s === 2 ? 0 : s === 3 ? center - view.clientHeight * 0.21 : center,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    };
    const observer = new ResizeObserver(align);

    observer.observe(view.firstElementChild!);
    observer.observe(view);

    return () => observer.disconnect();
  }, [s, index, result]);
  const counts = countChanges(result?.ops ?? []);

  return (
    <>
      <h1 key={s} className="rise">
        {s === 2
          ? "Compare files"
          : s === 3
            ? "What changed?"
            : clauses[index][0]}
      </h1>
      <div className="demo rise">
        <header>
          {files.oldFile.name} → {files.newFile.name}
          {s >= 3 && result && (
            <span className="flex gap-4">
              <b className="red">−{counts.removed} removed</b>
              <b className="green">+{counts.added} added</b>
            </span>
          )}
          {index >= 0 && <span>Clause {index + 1} / 3</span>}
        </header>
        <div ref={root} inert className="results" data-target={index >= 0}>
          <PdfDiffView {...files} onResult={report} />
        </div>
      </div>
    </>
  );
}
