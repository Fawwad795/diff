import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import { Button, Kbd } from "@heroui/react";

import { Minimap } from "./Minimap";
import {
  countChanges,
  DiffResult,
  findChanges,
  isTypingTarget,
  nextIndex,
  previousIndex,
} from "./navigation";

import { ArrowDownIcon, ArrowUpIcon } from "@/components/icons";

const FOCUS_CLASS = "change-focus";
const FOCUS_MS = 1000;

interface ChangeNavProps {
  /** The result the open view reported, or null while it has none to show. */
  result: DiffResult | null;
  /** The element the view draws into. Changes are found by `data-change` under it. */
  viewRoot: RefObject<HTMLElement | null>;
}

/**
 * The change summary and previous/next buttons. Works for every view, because
 * it only looks for elements that carry `data-change`.
 */
export function ChangeNav({ result, viewRoot }: ChangeNavProps) {
  const [current, setCurrent] = useState(-1);
  const [total, setTotal] = useState(0);
  const focusTimer = useRef<number | undefined>(undefined);

  // Count the marked changes, and count again whenever the view redraws.
  useEffect(() => {
    const root = viewRoot.current;

    if (!root) return;
    let first: HTMLElement | undefined;
    const recount = () => {
      const elements = findChanges(root);

      if (first !== elements[0]) setCurrent(-1);
      first = elements[0];
      setTotal(elements.length);
    };

    recount();
    const observer = new MutationObserver(recount);

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-change"],
    });

    return () => observer.disconnect();
  }, [viewRoot, result]);

  useEffect(() => setCurrent(-1), [result]);

  const goTo = useCallback(
    (index: number, target?: HTMLElement) => {
      const root = viewRoot.current;

      if (!root || (index < 0 && !target)) return;
      const el = target ?? findChanges(root)[index];

      if (!el) return;
      setCurrent(index);
      el.dispatchEvent(new Event("reveal-change", { bubbles: true }));
      el.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      document
        .querySelectorAll(`.${FOCUS_CLASS}`)
        .forEach((old) => old.classList.remove(FOCUS_CLASS));
      el.classList.add(FOCUS_CLASS);
      window.clearTimeout(focusTimer.current);
      focusTimer.current = window.setTimeout(
        () => el.classList.remove(FOCUS_CLASS),
        FOCUS_MS,
      );
    },
    [viewRoot],
  );

  const next = useCallback(
    () => goTo(nextIndex(current, total)),
    [goTo, current, total],
  );
  const previous = useCallback(
    () => goTo(previousIndex(current, total)),
    [goTo, current, total],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (event.key === "j") next();
      else if (event.key === "k") previous();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [next, previous]);

  useEffect(() => () => window.clearTimeout(focusTimer.current), []);

  // Until a view reports a result there is nothing to summarise. The view
  // shows its own progress and error messages.
  if (!result) return null;

  const { added, removed } = countChanges(result.ops);

  return (
    <div
      aria-label="Changes"
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
      role="toolbar"
    >
      {(added > 0 || removed > 0) && <Minimap jump={goTo} root={viewRoot} />}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
        {/* With nothing added or removed, "+0" and "-0" in green and red only
            look like changes, so the bar says so in plain words. */}
        {added === 0 && removed === 0 ? (
          <span className="font-semibold">No changes</span>
        ) : (
          <>
            <span className="font-semibold text-[var(--diff-added-mark)]">
              +{added} added
            </span>
            <span className="font-semibold text-[var(--diff-removed-mark)]">
              -{removed} removed
            </span>
          </>
        )}
        <span className="border-l border-separator pl-3 text-xs text-muted">
          Myers {result.elapsedMs.toFixed(1)} ms
        </span>
      </p>

      <div className="ml-auto flex items-center gap-2">
        <span
          aria-live="polite"
          className="mr-1 text-sm text-muted tabular-nums"
        >
          {total === 0
            ? ""
            : current < 0
              ? `${total} ${total === 1 ? "change" : "changes"}`
              : `Change ${current + 1} of ${total}`}
        </span>
        <Button
          aria-label="Previous change (k)"
          isDisabled={total === 0}
          size="sm"
          variant="tertiary"
          onPress={previous}
        >
          <ArrowUpIcon />
          {/* The keys only help with a keyboard, so phones do not show them. */}
          <Kbd className="hidden sm:inline-flex">k</Kbd>
        </Button>
        <Button
          aria-label="Next change (j)"
          isDisabled={total === 0}
          size="sm"
          variant="tertiary"
          onPress={next}
        >
          <ArrowDownIcon />
          <Kbd className="hidden sm:inline-flex">j</Kbd>
        </Button>
      </div>
    </div>
  );
}
