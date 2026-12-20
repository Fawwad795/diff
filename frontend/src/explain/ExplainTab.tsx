import type { ChosenFiles } from "@/app/UploadPanel";
import type { DiffResult } from "@/viewer/navigation";
import type { Step } from "@diff/engine";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { recordSearch, myersDiff } from "@diff/engine";
import {
  ArrowRight,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import { EditGrid, type Selection } from "./EditGrid";
import { route } from "./grid";
import { caption, PRESETS, replay } from "./replay";
import { loadLines, type SourceLines } from "./sourceLines";

import { Loading } from "@/app/Status";

type Run = Pick<DiffResult, "a" | "b" | "ops" | "comparisons">;
function run({ a, b }: SourceLines): Run {
  const stats = { comparisons: 0 };
  const ops = myersDiff(a, b, undefined, stats);

  return { a, b, ops, ...stats };
}
const demo = run(PRESETS[0]);

export function ExplainTab({
  chosen,
  result,
}: {
  chosen: ChosenFiles | null;
  result: DiffResult | null;
}) {
  const [example, setExample] = useState(false);
  const [files, setFiles] = useState<Run | null>(result);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!chosen || result) return;
    let cancelled = false;

    loadLines(chosen)
      .then((input) => {
        if (!cancelled) setFiles(run(input));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [chosen, result]);

  if (!example && !files) {
    if (chosen && !failed)
      return (
        <div className="explain-welcome">
          <Loading>Reading both documents…</Loading>
        </div>
      );

    return (
      <section className="explain-welcome">
        <div className="panel max-w-lg px-6 py-10 text-center sm:px-12">
          <h1>Welcome to Explain</h1>
          <p className="my-5 leading-relaxed text-muted">
            {failed
              ? "We couldn’t compare these files. Try a smaller pair with readable text. "
              : ""}
            Would you like to see how Diff finds the fewest edits using a simple
            example?
          </p>
          <Button onPress={() => setExample(true)}>
            Show me an example <ArrowRight size={16} />
          </Button>
        </div>
      </section>
    );
  }
  const input = example ? demo : files!;

  return (
    <section className="walkthrough mx-auto max-w-5xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1>How Diff finds changes</h1>
          <p className="mt-1 text-sm text-muted break-all">
            {example
              ? input.a.join("") + " → " + input.b.join("")
              : chosen?.oldFile.name + " → " + chosen?.newFile.name}
          </p>
        </div>
        {files && (
          <button
            className="grid-link"
            type="button"
            onClick={() => setExample(!example)}
          >
            {example ? "Use my documents" : "Try a simple example"}
          </button>
        )}
      </div>
      <Walkthrough
        key={String(example)}
        example={example}
        input={input}
        unit={
          example
            ? "letter"
            : chosen?.kind === "docx"
              ? "paragraph or row"
              : "line"
        }
      />
    </section>
  );
}

function stepItems(step: Step): Selection {
  switch (step.t) {
    case "compare":
      return { x: step.x, y: step.y };
    case "move":
      return step.dir === "down"
        ? { y: step.from.y }
        : step.dir === "right"
          ? { x: step.from.x }
          : {};
    case "back":
      return {
        x: "a" in step.op ? step.op.a : undefined,
        y: "b" in step.op ? step.op.b : undefined,
      };
    default:
      return {};
  }
}

function Walkthrough({
  input,
  example,
  unit,
}: {
  input: Run;
  example: boolean;
  unit: string;
}) {
  const { a, b, ops, comparisons } = input;
  const points = useMemo(() => route(ops), [ops]);
  const trace = useMemo(() => recordSearch(a, b), [a, b]);
  const [search, setSearch] = useState(false);
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const inspector = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);

  useEffect(() => {
    if (selection && window.matchMedia("(max-width:1023px)").matches)
      inspector.current?.scrollIntoView({ block: "nearest" });
  }, [selection]);
  const [speed, setSpeed] = useState(1);
  const total = search && trace ? trace.length : ops.length;
  const picture = useMemo(
    () => (search && trace ? replay(trace, count) : null),
    [search, trace, count],
  );
  const step = search ? trace?.[count - 1] : null;
  const op = ops[count - 1];
  const edits = ops.length * 2 - a.length - b.length;
  const complete = count === total;
  const pick = (item: Selection | null) => {
    setPlaying(false);
    setSelection(item);
  };
  const seek = (to: number) => {
    pick(null);
    setCount(to);
  };
  const toggle = () => {
    setSelection(null);
    if (complete) setCount(0);
    setPlaying(!playing);
  };

  useEffect(() => {
    if (!playing) return;
    if (count >= total) {
      setPlaying(false);

      return;
    }
    const interval = Math.min(1100, 45000 / total) / speed;
    const stride = Math.max(1, Math.ceil(80 / interval));
    const timer = window.setTimeout(
      () => setCount(Math.min(total, count + stride)),
      interval * stride,
    );

    return () => window.clearTimeout(timer);
  }, [playing, count, speed, total]);

  const active =
    selection ??
    (step
      ? stepItems(step)
      : op && !search
        ? { x: "a" in op ? op.a : undefined, y: "b" in op ? op.b : undefined }
        : {});
  const text = step
    ? caption(step, a, b)
    : search
      ? "Watch Myers explore possible routes before tracing the shortest one back."
      : !op
        ? "Start at the top left. Each move keeps, removes or adds one " +
          unit +
          "."
        : op.kind === "equal"
          ? "Move diagonally. Both versions keep this " + unit + "."
          : op.kind === "insert"
            ? "Move down. Add this " + unit + " from the revised version."
            : "Move right. Remove this " + unit + " from the original.";
  const cells = a.length * b.length;
  const difference = cells - comparisons;
  const reduction = cells ? (100 * difference) / cells : 0;
  const editSteps = useMemo(
    () => ops.flatMap((op, i) => (op.kind === "equal" ? [] : [i + 1])),
    [ops],
  );
  const nextEdit =
    search || example ? -1 : (editSteps.find((i) => i > count) ?? -1);
  const countNow = picture?.comparisons ?? comparisons;
  const progress = total ? (count / total) * 100 : 0;
  const point = points[count];

  return (
    <>
      <div className="panel playback">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              isIconOnly
              aria-label="Previous step"
              isDisabled={!count}
              size="sm"
              variant="ghost"
              onPress={() => seek(count - 1)}
            >
              <ChevronLeft size={17} />
            </Button>
            <Button
              className="min-w-24"
              isDisabled={!total}
              size="sm"
              onPress={toggle}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? "Pause" : complete ? "Replay" : "Play"}
            </Button>
            <Button
              isIconOnly
              aria-label="Next step"
              isDisabled={complete}
              size="sm"
              variant="ghost"
              onPress={() => seek(count + 1)}
            >
              <ChevronRight size={17} />
            </Button>
          </div>
          <div className="flex min-w-44 flex-1 items-center gap-3">
            <input
              aria-label="Step"
              className="range min-w-0 flex-1"
              disabled={!total}
              max={total}
              min={0}
              style={{ "--range-fill": progress + "%" } as React.CSSProperties}
              type="range"
              value={count}
              onChange={(event) => seek(+event.target.value)}
            />
            <span className="text-xs text-muted tabular-nums">
              {count} / {total}
            </span>
            <select
              aria-label="Playback speed"
              className="bg-surface text-xs"
              value={speed}
              onChange={(event) => setSpeed(+event.target.value)}
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
        <EditGrid
          a={a}
          active={active}
          b={b}
          count={count}
          example={example}
          pick={pick}
          picture={picture}
          points={points}
          selection={selection}
        />
        <div className="flex min-w-0 flex-col gap-3">
          <div ref={inspector} className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">
                {selection
                  ? selection.x !== undefined && selection.y !== undefined
                    ? a[selection.x] === b[selection.y]
                      ? "Text matches"
                      : "Text differs"
                    : "Inspect text"
                  : complete
                    ? "Shortest path complete"
                    : search
                      ? "Search in progress"
                      : "Shortest path"}
              </h2>
              {selection ? (
                <Button
                  isIconOnly
                  aria-label="Close text preview"
                  size="sm"
                  variant="ghost"
                  onPress={() => pick(null)}
                >
                  <X size={16} />
                </Button>
              ) : (
                <span className="text-sm text-muted tabular-nums">
                  {picture
                    ? "Round " + (picture.d ?? 0)
                    : point.x + point.y - count + " kept"}
                </span>
              )}
            </div>
            {!selection && (
              <p
                aria-live={playing ? "off" : "polite"}
                className="mt-2 text-sm leading-relaxed break-words"
              >
                {!total ? "Both documents are empty." : text}
              </p>
            )}
            {(
              [
                ["Original", a, active.x],
                ["Revised", b, active.y],
              ] as const
            ).map(([name, items, index]) => {
              if (index === undefined || index >= items.length) return null;

              return (
                <div key={name} className="mt-3 border-t border-separator pt-3">
                  <div className="text-xs text-muted">
                    {name} · {unit} {index + 1}
                  </div>
                  <p className="source-preview">
                    {items[index] || "Blank line"}
                  </p>
                </div>
              );
            })}
            {!selection && (
              <div className="mt-4 border-t border-separator pt-3 text-sm">
                {search ? (
                  <span className="text-muted">
                    Blue = match · Amber ≠ different
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    <span>↘ Keep</span>
                    <span className="text-[var(--diff-removed-mark)]">
                      → Remove
                    </span>
                    <span className="text-[var(--diff-added-mark)]">↓ Add</span>
                  </div>
                )}
                {nextEdit > 0 && (
                  <button
                    className="grid-link mt-3"
                    type="button"
                    onClick={() => seek(nextEdit)}
                  >
                    Jump to next edit
                  </button>
                )}
                <p className="mt-2">
                  {edits} {edits === 1 ? "edit" : "edits"} needed · {a.length}{" "}
                  original · {b.length} revised
                </p>
              </div>
            )}
          </div>
          <details className="panel algorithm-details">
            <summary>Algorithm details</summary>
            <div className="grid grid-cols-1 gap-3 p-4 pt-0">
              {trace ? (
                <Button
                  size="sm"
                  variant="tertiary"
                  onPress={() => {
                    seek(0);
                    setSearch(!search);
                    setPlaying(!search);
                  }}
                >
                  {search ? "Return to shortest path" : "Replay Myers’ search"}
                </Button>
              ) : (
                <p className="text-sm text-muted">
                  This search exceeds the detailed replay limit. The path above
                  includes every edit and match.
                </p>
              )}
              <dl className="divide-y divide-separator">
                <Counter
                  label={search ? "Comparisons so far" : "Myers comparisons"}
                  value={countNow.toLocaleString()}
                />
                <Counter label="Edit distance" value={String(edits)} />
                <Counter
                  label="Full table cells"
                  note={a.length + " × " + b.length}
                  value={cells.toLocaleString()}
                />
              </dl>
              <p className="text-sm text-muted">
                {difference > 0
                  ? difference.toLocaleString() +
                    " fewer comparisons than filling every cell of the table (" +
                    (reduction >= 99.95
                      ? "over 99.9"
                      : reduction < 0.05
                        ? "under 0.1"
                        : reduction.toFixed(1)) +
                    "%)."
                  : difference === 0
                    ? cells
                      ? "The search made one comparison per table cell on average."
                      : "An empty side needs no line comparisons."
                    : "The search used " +
                      (-difference).toLocaleString() +
                      " more comparisons than the full table."}{" "}
                Counts refer to the complete search.
              </p>
              {picture && (
                <>
                  <details>
                    <summary>Current diagonals</summary>
                    <Frontier current={picture.k} frontier={picture.frontier} />
                  </details>
                  {picture.ops && (
                    <details>
                      <summary>Full edit sequence</summary>
                      <Edits a={a} b={b} picture={picture} />
                    </details>
                  )}
                </>
              )}
            </div>
          </details>
        </div>
      </div>
    </>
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
      <dd className="text-base font-semibold tabular-nums">{props.value}</dd>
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
      <ol className="panel flex max-h-80 flex-col overflow-auto py-2 font-mono text-sm leading-6">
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
