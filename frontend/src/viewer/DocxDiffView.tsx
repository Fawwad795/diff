import type { DiffResult } from "./navigation";

// Placeholder: shows the two file names until the Docx view is built.

export interface DocxDiffViewProps {
  oldFile: File;
  newFile: File;
  /** Called once the diff is done, so the summary and navigation can show it. */
  onResult?: (result: DiffResult) => void;
}

export function DocxDiffView({ oldFile, newFile }: DocxDiffViewProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-default p-6">
      <p className="text-sm text-muted">Word view (placeholder)</p>
      <p>
        Old: <strong>{oldFile.name}</strong>
      </p>
      <p>
        New: <strong>{newFile.name}</strong>
      </p>
    </div>
  );
}
