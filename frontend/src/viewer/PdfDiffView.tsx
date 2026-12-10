import type { DiffResult } from "./navigation";

// Placeholder: shows the two file names until the PDF view is built.

export interface PdfDiffViewProps {
  oldFile: File;
  newFile: File;
  /** Called once the diff is done, so the summary and navigation can show it. */
  onResult?: (result: DiffResult) => void;
}

export function PdfDiffView({ oldFile, newFile }: PdfDiffViewProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-default p-6">
      <p className="text-sm text-muted">PDF view (placeholder)</p>
      <p>
        Old: <strong>{oldFile.name}</strong>
      </p>
      <p>
        New: <strong>{newFile.name}</strong>
      </p>
    </div>
  );
}
