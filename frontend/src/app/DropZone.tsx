import { useRef, useState } from "react";
import { FileText, FileUp } from "lucide-react";

import { ACCEPTED_EXTENSIONS } from "./fileKind";

interface DropZoneProps {
  label: string;
  file: File | null;
  onFile: (file: File) => void;
  onTooMany: () => void;
  onPair: (original: File, revised: File) => void;
}

export function DropZone({
  label,
  file,
  onFile,
  onPair,
  onTooMany,
}: DropZoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <button
        aria-label={
          label + (file ? ": replace " + file.name : ": choose a file")
        }
        className="drop"
        data-dragging={dragging}
        title={file?.name}
        type="button"
        onClick={() => input.current?.click()}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const files = event.dataTransfer.files;

          if (files.length > 2) onTooMany();
          else if (files.length === 2) onPair(files[0], files[1]);
          else if (files.length === 1) onFile(files[0]);
        }}
      >
        {file ? (
          <>
            <FileText aria-hidden size={30} strokeWidth={1.4} />
            <strong className="max-w-full truncate font-medium">
              {file.name}
            </strong>
            <span className="text-xs text-muted">
              {(file.size / 1024).toFixed(1)} KB ·{" "}
              <span className="browse">Replace</span>
            </span>
          </>
        ) : (
          <>
            <FileUp aria-hidden size={30} strokeWidth={1.4} />
            <span>
              {dragging ? (
                "Drop here"
              ) : (
                <>
                  Drop a file or <span className="browse">browse</span>
                </>
              )}
            </span>
          </>
        )}
      </button>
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
    </>
  );
}
