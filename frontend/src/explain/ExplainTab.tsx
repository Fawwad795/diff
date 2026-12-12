// The Explain tab: watch Myers' algorithm run on an edit grid, one action at a
// time, forward and backward.

import type { ChosenFiles } from "@/app/UploadPanel";
import type { SourceLines } from "./sourceLines";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { myersSteps } from "@diff/engine";

import { EditGrid } from "./EditGrid";
import { caption, MAX_LINES, PRESETS, replay } from "./replay";
import { loadLines } from "./sourceLines";

import { Loading } from "@/app/Status";
import { StickyBar } from "@/app/StickyBar";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PauseIcon,
  PlayIcon,
} from "@/components/icons";

const FILES = "files";
const PLAY_MS = 1000;

interface ExplainTabProps {
  /** The two files open in Compare, if any. */
  chosen: ChosenFiles | null;
}

type FileLines =
  | { status: "none" }
  | { status: "loading" }
  | { status: "ready"; lines: SourceLines }
  | { status: "unavailable"; message: string };

/** Single letters label the grid themselves; lines are numbered instead. */
function gridLabels(items: string[]): string[] {
  return items.every((item) => item.length === 1)
    ? items
    : items.map((_, index) => String(index + 1));
}

export function ExplainTab({ chosen }: ExplainTabProps) {
  const [source, setSource] = useState(chosen ? FILES : PRESETS[0].id);
  const [fileLines, setFileLines] = useState<FileLines>({
    status: chosen ? "loading" : "none",
  });
  // How many steps have been replayed: 1 is the first step.
  const [count, setCount] = useState(1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!chosen) return;
    let cancelled = false;
    const unavailable = (message: string) => {
      if (cancelled) return;
      setFileLines({ status: "unavailable", message });
      setSource((now) => (now === FILES ? PRESETS[0].id : now));
    };

    setFileLines({ status: "loading" });
    loadLines(chosen)
      .then((lines) => {
        if (cancelled) return;
        if (lines) setFileLines({ status: "ready", lines });
        else unavailable("The Explain tab cannot read PDF files yet.");
      })
      .catch(() => unavailable("Could not read the two files."));

    return () => {
      cancelled = true;
    };
  }, [chosen]);

  const preset = PRESETS.find((p) => p.id === source);
  const input: SourceLines | null =
    preset ?? (fileLines.status === "ready" ? fileLines.lines : null);
  const steps = useMemo(
    () => (input ? myersSteps(input.a, input.b) : []),
    [input],
  );
  const total = steps.length;
  const picture = useMemo(() => replay(steps, count), [steps, count]);

  const choose = (id: string) => {
    setSource(id);
    setCount(1);
    setPlaying(false);
  };

  // A new input starts from its first step.
  useEffect(() => {
    setCount(1);
    setPlaying(false);
  }, [steps]);

  // Play: one step a second, stopping on the last step.
  useEffect(() => {
    if (!playing) return;
    if (count >= total) {
      setPlaying(false);

      return;
    }
    const timer = window.setTimeout(() => setCount((c) => c + 1), PLAY_MS);

    return () => window.clearTimeout(timer);
  }, [playing, count, total]);

  const togglePlay = () => {
    if (!playing && count >= total) setCount(1);
    setPlaying(!playing);
  };
  const step = (by: number) => {
    setPlaying(false);
    setCount((c) => Math.max(1, Math.min(total, c + by)));
  };

  const sources = [
    ...PRESETS.map((p) => ({
      id: p.id,
      label: `${p.a.join("")} → ${p.b.join("")}`,
      disabled: false,
    })),
    {
      id: FILES,
      label: `Your files (first ${MAX_LINES} lines)`,
      disabled: fileLines.status !== "ready",
    },
  ];

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">How the comparison works</h1>
        <p className="text-base text-muted">
          Myers&apos; algorithm looks for the shortest path from the top-left
          corner of this grid to the bottom-right. A diagonal move keeps an
          item, a move right deletes an old item and a move down inserts a new
          one.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div
          aria-label="What to step through"
          className="flex flex-wrap gap-2"
          role="group"
        >
          {sources.map(({ id, label, disabled }) => (
            <button
              key={id}
              aria-pressed={source === id}
              className="pill pill--filled"
              disabled={disabled}
              type="button"
              onClick={() => choose(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {fileLines.status === "none" && (
          <p className="text-sm text-muted">
            Open two files in Compare to step through their first {MAX_LINES}{" "}
            lines.
          </p>
        )}
        {fileLines.status === "unavailable" && (
          <p className="text-sm text-muted">{fileLines.message}</p>
        )}
      </div>

      {!input ? (
        <Loading>Reading files…</Loading>
      ) : (
        <>
          {/* Stays in view while the grid scrolls, like the change summary. */}
          <StickyBar>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <Button
                  isDisabled={count <= 1}
                  size="sm"
                  variant="secondary"
                  onPress={() => step(-1)}
                >
                  <ArrowLeftIcon />
                  Back
                </Button>
                <Button
                  className="min-w-20"
                  size="sm"
                  variant="primary"
                  onPress={togglePlay}
                >
                  {playing ? <PauseIcon /> : <PlayIcon />}
                  {playing ? "Pause" : "Play"}
                </Button>
                <Button
                  isDisabled={count >= total}
                  size="sm"
                  variant="secondary"
                  onPress={() => step(1)}
                >
                  Next
                  <ArrowRightIcon />
                </Button>
              </div>
              <div className="flex min-w-40 flex-1 items-center gap-4">
                <input
                  aria-label="Step"
                  className="range min-w-0 flex-1"
                  max={total}
                  min={1}
                  style={
                    {
                      "--range-fill": `${total > 1 ? ((count - 1) / (total - 1)) * 100 : 100}%`,
                    } as React.CSSProperties
                  }
                  type="range"
                  value={count}
                  onChange={(event) => {
                    setPlaying(false);
                    setCount(Number(event.target.value));
                  }}
                />
                <span className="whitespace-nowrap text-sm text-muted tabular-nums">
                  Step {count} of {total}
                </span>
              </div>
            </div>
            <p
              aria-live="polite"
              className="flex min-h-10 items-center border-t border-separator pt-2 text-base"
            >
              {caption(steps[count - 1], input.a, input.b)}
            </p>
          </StickyBar>

          {/* Two equal columns, so the counters and the diagonals have room
              next to a large grid. The grid shrinks to fit its half. */}
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <EditGrid
                aLabels={gridLabels(input.a)}
                bLabels={gridLabels(input.b)}
                picture={picture}
              />
              <Legend />
            </div>

            <div className="flex min-w-0 flex-col gap-6">
              <dl className="panel flex flex-col divide-y divide-separator">
                <Counter
                  label="Round"
                  value={picture.d === null ? "–" : String(picture.d)}
                />
                <Counter
                  label="Comparisons so far"
                  value={String(picture.comparisons)}
                />
                <Counter
                  label="Naive table cells"
                  note={`${input.a.length} × ${input.b.length}`}
                  value={String(input.a.length * input.b.length)}
                />
              </dl>

              <Frontier current={picture.k} frontier={picture.frontier} />

              {picture.ops && (
                <Edits a={input.a} b={input.b} picture={picture} />
              )}
            </div>
          </div>

          {source === FILES && (
            <div className="grid gap-6 md:grid-cols-2">
              <Lines items={input.a} title="Old lines" />
              <Lines items={input.b} title="New lines" />
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** One row of the counters: the name on the left, the number on the right. */
function Counter(props: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-2">
      <dt className="text-sm text-muted">
        {props.label}
        {props.note && <span className="tabular-nums"> ({props.note})</span>}
      </dt>
      <dd className="text-2xl font-semibold tabular-nums">{props.value}</dd>
    </div>
  );
}

/** The furthest x saved on each diagonal, with the current diagonal marked. */
function Frontier(props: {
  frontier: { k: number; x: number }[];
  current: number | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-base font-semibold">Furthest x on each diagonal</h2>
      {props.frontier.length === 0 ? (
        <p className="text-sm text-muted">Nothing saved yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1 font-mono text-sm tabular-nums">
            <tbody>
              <tr>
                <th className="whitespace-nowrap pr-4 text-left font-sans font-normal text-muted">
                  Diagonal k
                </th>
                {props.frontier.map(({ k }) => (
                  <td
                    key={k}
                    className={clsx(
                      "min-w-9 rounded-lg px-1 py-2 text-center",
                      k === props.current
                        ? "bg-accent-soft text-accent-soft-foreground"
                        : "bg-surface-secondary text-muted",
                    )}
                  >
                    {k}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="whitespace-nowrap pr-4 text-left font-sans font-normal text-muted">
                  Furthest x
                </th>
                {props.frontier.map(({ k, x }) => (
                  <td
                    key={k}
                    className={clsx(
                      "min-w-9 rounded-lg px-1 py-2 text-center font-semibold",
                      k === props.current
                        ? "bg-accent-soft text-accent-soft-foreground"
                        : "bg-surface-secondary",
                    )}
                  >
                    {x}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** The finished edit script, in document order. */
function Edits(props: {
  a: string[];
  b: string[];
  picture: ReturnType<typeof replay>;
}) {
  const { a, b, picture } = props;
  const edits = picture.edits ?? 0;

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-base font-semibold">
        Result: {edits} {edits === 1 ? "edit" : "edits"}, found with{" "}
        {picture.comparisons} comparisons out of {a.length * b.length} cells
      </h2>
      <ol className="panel flex flex-col overflow-hidden py-2 font-mono text-sm leading-6">
        {(picture.ops ?? []).map((op, index) => {
          const sign =
            op.kind === "equal" ? " " : op.kind === "delete" ? "-" : "+";
          const text = op.kind === "insert" ? b[op.b] : a[op.a];

          return (
            <li
              key={index}
              className={clsx(
                "flex gap-2 px-4",
                op.kind === "equal" && "text-muted",
                op.kind === "insert" && "bg-[var(--diff-added)]",
                op.kind === "delete" && "bg-[var(--diff-removed)]",
              )}
            >
              <span
                aria-label={
                  op.kind === "equal"
                    ? "kept"
                    : op.kind === "delete"
                      ? "deleted"
                      : "inserted"
                }
                className={clsx(
                  "w-4 shrink-0 text-center font-semibold",
                  op.kind === "insert" && "text-[var(--diff-added-mark)]",
                  op.kind === "delete" && "text-[var(--diff-removed-mark)]",
                )}
              >
                {sign}
              </span>
              <span className="truncate">{text}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The lines behind the numbers on the grid. */
function Lines(props: { title: string; items: string[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.items.length === 0 ? (
        <p className="text-sm text-muted">This file has no lines.</p>
      ) : (
        <ol className="panel flex flex-col py-2 font-mono text-sm leading-6">
          {props.items.map((item, index) => (
            <li key={index} className="flex min-w-0 gap-4 px-4">
              <span className="w-6 shrink-0 text-right text-muted">
                {index + 1}
              </span>
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Legend() {
  const swatch = "inline-block h-4 w-4 rounded-sm border border-separator";

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
      <li className="flex items-center gap-2">
        <span
          className={swatch}
          style={{ background: "var(--explain-same)" }}
        />
        compared, same
      </li>
      <li className="flex items-center gap-2">
        <span
          className={swatch}
          style={{ background: "var(--explain-differ)" }}
        />
        compared, different
      </li>
      <li className="flex items-center gap-2">
        <span className="inline-block h-1 w-6 rounded-full bg-accent" />
        this round, then the shortest path
      </li>
      <li className="flex items-center gap-2">
        <span className="inline-block h-0.5 w-6 rounded-full bg-muted opacity-60" />
        earlier rounds
      </li>
    </ul>
  );
}
