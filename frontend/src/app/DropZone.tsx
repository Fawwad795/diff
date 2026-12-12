import { useRef, useState } from "react";
import clsx from "clsx";

import { ACCEPTED_EXTENSIONS } from "./fileKind";

import { FileCheckIcon, FileUpIcon } from "@/components/icons";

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
        "group flex min-h-40 min-w-0 flex-1 cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-surface p-6 text-center outline-none",
        "transition-[background-color,border-color,transform] duration-150 active:scale-[0.99]",
        "focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        dragging
          ? "border-dashed border-accent bg-accent-soft"
          : file
            ? "border-solid border-accent/40 hover:border-accent hover:bg-accent-soft"
            : "border-dashed border-border hover:border-accent/60 hover:bg-accent-soft/50",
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
      <span
        className={clsx(
          "flex size-10 items-center justify-center rounded-full transition-colors duration-150",
          file || dragging
            ? "bg-accent-soft text-accent-soft-foreground"
            : "bg-default text-muted group-hover:text-accent-soft-foreground",
        )}
      >
        {file ? <FileCheckIcon size={20} /> : <FileUpIcon size={20} />}
      </span>
      <span className="text-sm font-medium text-muted">{label}</span>
      {/* Breaks inside a word only when one word, such as a long file name, is
          wider than the box. */}
      <span className="text-base font-semibold wrap-anywhere">
        {file ? file.name : "Drop a file here or click to choose"}
      </span>
      <span className="text-sm text-muted">
        {file ? "Click to choose another file" : ".txt, .docx or .pdf"}
      </span>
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
