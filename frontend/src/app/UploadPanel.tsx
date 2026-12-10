import { useState } from "react";
import { Button, Dropdown, Label, Spinner } from "@heroui/react";

import { DropZone } from "./DropZone";
import { ErrorMessage } from "./ErrorMessage";
import { checkPair, FileKind } from "./fileKind";
import { loadSample, SAMPLES } from "./samples";

export interface ChosenFiles {
  oldFile: File;
  newFile: File;
  kind: FileKind;
}

interface UploadPanelProps {
  onCompare: (files: ChosenFiles) => void;
}

export function UploadPanel({ onCompare }: UploadPanelProps) {
  const [oldFile, setOldFile] = useState<File | null>(null);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const check = checkPair(oldFile?.name ?? null, newFile?.name ?? null);
  const error = check.ok ? null : check.error;

  // A sample that failed to load says nothing about the files chosen by hand,
  // so its message goes away as soon as one is chosen.
  const chooseFile = (set: (file: File) => void, file: File) => {
    setSampleError(null);
    set(file);
  };

  const swap = () => {
    setOldFile(newFile);
    setNewFile(oldFile);
  };

  const openSample = async (id: string) => {
    const pair = SAMPLES.find((sample) => sample.id === id);

    if (!pair) return;
    setSampleError(null);
    setLoadingSample(true);
    try {
      onCompare(await loadSample(pair));
    } catch (err) {
      setSampleError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Compare two versions</h1>
        <p className="text-base text-muted">
          Choose the old and the new version of a text, Word or PDF file. Files
          never leave your browser.
        </p>
      </div>

      <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-center">
        <DropZone
          file={oldFile}
          label="Old version"
          onFile={(file) => chooseFile(setOldFile, file)}
        />
        <Button
          aria-label="Swap the two files"
          className="self-center"
          isDisabled={!oldFile && !newFile}
          variant="tertiary"
          onPress={swap}
        >
          ⇄ Swap
        </Button>
        <DropZone
          file={newFile}
          label="New version"
          onFile={(file) => chooseFile(setNewFile, file)}
        />
      </div>

      {(error || sampleError) && (
        <ErrorMessage>{error ?? sampleError}</ErrorMessage>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button
          isDisabled={!check.ok}
          variant="primary"
          onPress={() => {
            if (check.ok && oldFile && newFile) {
              onCompare({ oldFile, newFile, kind: check.kind });
            }
          }}
        >
          Compare
        </Button>

        <Dropdown>
          <Button isPending={loadingSample} variant="secondary">
            Try a sample
          </Button>
          <Dropdown.Popover>
            <Dropdown.Menu
              aria-label="Sample file pairs"
              onAction={(key) => openSample(String(key))}
            >
              {SAMPLES.map((sample) => (
                <Dropdown.Item
                  key={sample.id}
                  id={sample.id}
                  textValue={sample.label}
                >
                  <Label>{sample.label}</Label>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>

        {loadingSample && (
          <span
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-muted"
          >
            <Spinner size="sm" /> Reading files…
          </span>
        )}
      </div>
    </section>
  );
}
