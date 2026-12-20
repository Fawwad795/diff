import type { DiffResult } from "./navigation";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { DiffTooLargeError, MAX_EDITS } from "@diff/engine";

import { compareUnits } from "./navigation";
import { Gutter } from "./Gutter";
import { buildRows, collapseRows, splitByMarks, TextRow } from "./textRows";

import { loadText } from "@/adapters/text";
import { ErrorMessage } from "@/app/ErrorMessage";
import { Loading, NoChanges } from "@/app/Status";
import { UnfoldIcon } from "@/components/icons";

export interface TextDiffViewProps {
  oldFile: File;
  newFile: File;
  /** Called once the diff is done, so a summary and navigation can show it. */
  onResult?: (result: DiffResult) => void;
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; rows: TextRow[] };

const TOO_LARGE = `These files are too different to compare: more than ${MAX_EDITS.toLocaleString("en-US")} lines changed.`;
const UNREADABLE = "Could not read these files as text.";

/**
 * Compares two text files and shows them as one document: removed lines in
 * soft red, added lines in soft green, with `-` and `+` only in the gutter.
 */
export function TextDiffView({
  oldFile,
  newFile,
  onResult,
}: TextDiffViewProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  // The hidden runs the reader has opened, by the id of their first row.
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const report = useRef(onResult);

  report.current = onResult;

  useEffect(() => {
    let cancelled = false;

    setState({ status: "loading" });
    setOpened(new Set());

    (async () => {
      try {
        const [oldUnits, newUnits] = await Promise.all([
          loadText(oldFile),
          loadText(newFile),
        ]);
        const result = compareUnits(oldUnits, newUnits);
        const { ops } = result;

        if (cancelled) return;
        setState({ status: "done", rows: buildRows(oldUnits, newUnits, ops) });
        report.current?.(result);
      } catch (error) {
        if (cancelled) return;
        setState({
          status: "error",
          message: error instanceof DiffTooLargeError ? TOO_LARGE : UNREADABLE,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [oldFile, newFile]);

  if (state.status === "loading") {
    return <Loading>Comparing the files…</Loading>;
  }
  if (state.status === "error") {
    return <ErrorMessage>{state.message}</ErrorMessage>;
  }

  const { rows } = state;
  const unchanged = rows.every((row) => row.kind === "equal");
  const lastRow = rows[rows.length - 1];
  const digits = String(
    Math.max(lastRow?.oldLine ?? 1, lastRow?.newLine ?? 1, rows.length),
  ).length;

  return (
    <div className="flex flex-col gap-4">
      {unchanged && <NoChanges />}
      <div className="panel overflow-hidden py-2 font-mono text-sm leading-6">
        {collapseRows(rows).map((segment) => {
          const first = segment.rows[0].id;

          if (segment.type === "hidden" && !opened.has(first)) {
            const count = segment.rows.length;

            return (
              <button
                key={`hidden-${first}`}
                className="my-2 flex w-full cursor-pointer items-center gap-2 bg-surface-secondary px-4 py-2 text-left font-sans text-sm text-muted outline-none transition-colors duration-150 hover:bg-surface-tertiary hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                type="button"
                onClick={() => setOpened(new Set(opened).add(first))}
              >
                <UnfoldIcon />
                Show {count} unchanged {count === 1 ? "line" : "lines"}
              </button>
            );
          }

          return segment.rows.map((row) => (
            <Line key={row.id} digits={digits} row={row} />
          ));
        })}
      </div>
    </div>
  );
}

function Line({ row, digits }: { row: TextRow; digits: number }) {
  return (
    <div
      className={clsx(
        "flex gap-4 px-4",
        row.kind === "added" && "bg-[var(--diff-added)]",
        row.kind === "removed" && "bg-[var(--diff-removed)]",
      )}
      data-change={row.startsRun ? row.kind : undefined}
      data-edit={row.kind === "equal" ? undefined : row.kind}
      data-preview={row.kind === "equal" ? undefined : row.text.slice(0, 240)}
    >
      <Gutter
        digits={digits}
        kind={row.kind === "equal" ? undefined : row.kind}
        newLine={row.newLine}
        oldLine={row.oldLine}
      />
      <span className="min-h-6 min-w-0 flex-1 whitespace-pre-wrap break-words">
        {row.marks
          ? splitByMarks(row.text, row.marks).map((piece, index) =>
              piece.marked ? (
                // The words that changed, shaded darker than the line.
                <mark
                  key={index}
                  className={clsx(
                    "rounded-sm text-inherit",
                    row.kind === "added"
                      ? "bg-[var(--diff-added-strong)]"
                      : "bg-[var(--diff-removed-strong)]",
                  )}
                >
                  {piece.text}
                </mark>
              ) : (
                piece.text
              ),
            )
          : row.text}
      </span>
    </div>
  );
}
