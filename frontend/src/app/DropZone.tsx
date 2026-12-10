import { useRef, useState } from "react";
import clsx from "clsx";

import { ACCEPTED_EXTENSIONS } from "./fileKind";

interface DropZoneProps {
  label: string;
  file: File | null;
  onFile: (file: File) => void;
}

/** One drop target. Clicking it, or pressing Enter or Space, opens the file picker. */
export function DropZone({ label, file, onFile }: DropZoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = () => input.current?.click();

  return (
    <div
      aria-label={file ? `${label}: ${file.name}` : `${label}: choose a file`}
      className={clsx(
        "flex min-h-40 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-surface p-6 text-center transition-colors focus-visible:outline-2 focus-visible:outline-focus",
        dragging
          ? "border-accent bg-accent-soft"
          : file
            ? "border-accent/40"
            : "border-border hover:border-accent/60",
      )}
      data-testid={`drop-${label}`}
      role="button"
      tabIndex={0}
      onClick={pick}
      onDragLeave={() => setDragging(false)}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer.files[0];

        if (dropped) onFile(dropped);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pick();
        }
      }}
    >
      <span className="text-sm font-medium text-muted">{label}</span>
      <span className="break-all text-base font-semibold">
        {file ? file.name : "Drop a file here or click to choose"}
      </span>
      <span className="text-sm text-muted">.txt, .docx or .pdf</span>
      <input
        ref={input}
        hidden
        accept={ACCEPTED_EXTENSIONS}
        type="file"
        onChange={(event) => {
          const chosen = event.target.files?.[0];

          if (chosen) onFile(chosen);
          event.target.value = "";
        }}
      />
    </div>
  );
}
