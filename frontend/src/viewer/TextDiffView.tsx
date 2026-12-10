// Placeholder: shows the two file names until the Text view is built.

export interface TextDiffViewProps {
  oldFile: File;
  newFile: File;
}

export function TextDiffView({ oldFile, newFile }: TextDiffViewProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-default p-6">
      <p className="text-sm text-muted">Text view (placeholder)</p>
      <p>
        Old: <strong>{oldFile.name}</strong>
      </p>
      <p>
        New: <strong>{newFile.name}</strong>
      </p>
    </div>
  );
}
