import {
  ArrowRight,
  ArrowLeftRight,
  Files,
  Type,
  ChevronDown,
  LockKeyhole,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { useImperativeHandle, useState } from "react";
import { Button, Dropdown, Label } from "@heroui/react";

import { DropZone } from "./DropZone";
import { ErrorMessage } from "./ErrorMessage";
import { checkPair, FileKind, kindOf } from "./fileKind";
import { loadSample, SAMPLES } from "./samples";

const formats = {
  text: { label: "TXT", color: "#68788e", mark: "M7 10h9M7 13.5h9M7 17h6" },
  docx: {
    label: "DOCX",
    color: "#2866ce",
    mark: "M6.5 10l2.6 8 2.9-7 2.9 7 2.6-8",
  },
  pdf: {
    label: "PDF",
    color: "#d83939",
    mark: "M7 19c-2.5-1.5 6-5.8 10-4.5 2.3.7 1.5 2.8-.7 1.8C12 14.3 9 7 11 6.4 14 5.4 9.4 20.5 7 19Z",
  },
};

export function FileTypeIcon({
  kind,
  size = 22,
  className,
}: {
  kind: FileKind | null;
  size?: number;
  className?: string;
}) {
  if (!kind) return null;
  const { label, color, mark } = formats[kind];

  return (
    <span aria-hidden className={className} title={label}>
      <svg height={size} viewBox="0 0 24 24" width={size}>
        <path
          d="M5 1h9l6.5 6.5V21a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z"
          fill={color}
        />
        <path d="M14 1v5a1.5 1.5 0 0 0 1.5 1.5h5Z" fill="white" opacity=".5" />
        <path
          d={mark}
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={kind === "pdf" ? 1.3 : 1.8}
        />
      </svg>
    </span>
  );
}

export interface ChosenFiles {
  oldFile: File;
  newFile: File;
  kind: FileKind;
}

interface UploadPanelProps {
  initialFiles?: ChosenFiles;
  ref: React.Ref<() => ChosenFiles | null>;
  onCompare: (files: ChosenFiles) => void;
}

// Match the text adapter, which treats a final newline as a terminator.
function lineCount(text: string) {
  const count = text
    ? text.split("\n").length - Number(text.endsWith("\n"))
    : 0;

  return count === 1 ? "1 line" : count + " lines";
}

export function UploadPanel({
  onCompare,
  ref,
  initialFiles,
}: UploadPanelProps) {
  const [oldFile, setOldFile] = useState<File | null>(
    initialFiles?.oldFile ?? null,
  );
  const [newFile, setNewFile] = useState<File | null>(
    initialFiles?.newFile ?? null,
  );
  const [inputError, setInputError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const [paste, setPaste] = useState(false);
  const [drafts, setDrafts] = useState(["", ""]);
  const check = checkPair(oldFile?.name ?? null, newFile?.name ?? null);
  const error = check.ok ? null : check.error;

  // Read a snapshot only when the user opens Explain or starts a comparison.
  const inputs = (): ChosenFiles | null => {
    if (paste)
      return drafts.some(Boolean)
        ? {
            oldFile: new File([drafts[0]], "Original.txt"),
            newFile: new File([drafts[1]], "Revised.txt"),
            kind: "text",
          }
        : null;

    return check.ok && oldFile && newFile
      ? { oldFile, newFile, kind: check.kind }
      : null;
  };

  useImperativeHandle(ref, () => inputs);
  const chooseFile = (set: (file: File | null) => void, file: File | null) => {
    setInputError(null);
    set(file);
  };

  const swap = () => {
    setOldFile(newFile);
    setNewFile(oldFile);
  };

  const openSample = async (id: string) => {
    const pair = SAMPLES.find((sample) => sample.id === id);

    if (!pair) return;
    setInputError(null);
    setLoadingSample(true);
    try {
      onCompare(await loadSample(pair));
    } catch (err) {
      setInputError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingSample(false);
    }
  };

  const ready = paste ? drafts.some(Boolean) : check.ok;
  const message = inputError || (!paste && error);
  const compare = () => {
    const files = inputs();

    if (files && !loadingSample) onCompare(files);
  };

  return (
    <section className="workspace">
      <div className="workspace-heading">
        <h1>Compare versions</h1>
        <div aria-label="Input type" className="modes" role="group">
          {["Upload files", "Paste text"].map((name, i) => (
            <button
              key={name}
              aria-pressed={paste === Boolean(i)}
              type="button"
              onClick={() => {
                setInputError(null);
                setPaste(Boolean(i));
              }}
            >
              {i ? <Type size={15} /> : <Files size={15} />}
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="board">
        <div className="pair">
          {["Original", "Revised"].map((label, i) => {
            const file = i ? newFile : oldFile;
            const setFile = i ? setNewFile : setOldFile;
            const Mark = i ? Plus : Minus;

            return (
              <div key={label} className="pane">
                <div className="pane-heading">
                  <Mark aria-hidden size={17} strokeWidth={2.4} />
                  {label}
                  {paste ? (
                    <span className="ml-auto text-xs font-normal text-muted tabular-nums">
                      {lineCount(drafts[i])}
                    </span>
                  ) : (
                    file && (
                      <button
                        aria-label={"Remove " + label.toLowerCase() + " file"}
                        className="ml-auto"
                        type="button"
                        onClick={() => chooseFile(setFile, null)}
                      >
                        <X size={16} />
                      </button>
                    )
                  )}
                </div>
                {paste ? (
                  <textarea
                    aria-label={label + " text"}
                    placeholder="Type or paste here…"
                    value={drafts[i]}
                    onChange={(event) =>
                      setDrafts(
                        drafts.map((v, j) =>
                          i === j ? event.target.value : v,
                        ),
                      )
                    }
                    onKeyDown={(event) => {
                      if (
                        (event.ctrlKey || event.metaKey) &&
                        event.key === "Enter"
                      ) {
                        event.preventDefault();
                        compare();
                      }
                    }}
                  />
                ) : (
                  <DropZone
                    file={file}
                    label={label + " file"}
                    onFile={(selected) => chooseFile(setFile, selected)}
                    onPair={(original, revised) => {
                      setInputError(null);
                      setOldFile(original);
                      setNewFile(revised);
                    }}
                    onTooMany={() =>
                      setInputError(
                        "Drop one file per side or two files together.",
                      )
                    }
                  />
                )}
              </div>
            );
          })}
          <button
            aria-label="Swap versions"
            className="swap"
            title="Swap versions"
            type="button"
            onClick={() => (paste ? setDrafts([...drafts].reverse()) : swap())}
          >
            <ArrowLeftRight size={16} />
          </button>
        </div>
        {message && <ErrorMessage>{message}</ErrorMessage>}
        <div className="actions">
          <Dropdown>
            <Button isPending={loadingSample} variant="ghost">
              Try a sample <ChevronDown size={15} />
            </Button>
            <Dropdown.Popover className="sample-menu">
              <Dropdown.Menu
                aria-label="Sample file pairs"
                onAction={(key) => openSample(String(key))}
              >
                {SAMPLES.map((sample) => (
                  <Dropdown.Item
                    key={sample.id}
                    aria-label={sample.label}
                    id={sample.id}
                    textValue={sample.label}
                  >
                    <Label>{sample.label.split(" (")[0]}</Label>
                    <FileTypeIcon
                      className="ml-auto pl-6"
                      kind={kindOf(sample.oldName)}
                    />
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
          <Button isDisabled={!ready || loadingSample} onPress={compare}>
            Compare {paste ? "text" : "files"} <ArrowRight size={16} />
          </Button>
        </div>
      </div>
      <div className="workspace-note">
        <span>
          <LockKeyhole size={13} />
          Files stay in your browser
        </span>
        {paste ? (
          <span className="shortcut-hint">Ctrl or ⌘ + Enter to compare</span>
        ) : (
          <span
            aria-label="Supported formats: TXT, DOCX, PDF"
            className="file-formats"
            role="img"
          >
            <FileTypeIcon kind="text" size={18} />,
            <FileTypeIcon kind="docx" size={18} />,
            <FileTypeIcon kind="pdf" size={18} />
          </span>
        )}
      </div>
    </section>
  );
}
