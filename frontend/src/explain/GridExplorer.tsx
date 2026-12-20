import type { Point } from "@diff/engine";
import type { Picture } from "./replay";
import type { Selection } from "./EditGrid";

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ExternalLink,
  Minus,
  Plus,
  LocateFixed,
  X,
} from "lucide-react";

import { DEFAULT_CELL, fitCell, visibleIndices, pathWindow } from "./explorer";

interface Props {
  a: string[];
  b: string[];
  example: boolean;
  points: Point[];
  count: number;
  picture: Picture | null;
}

export function ExploreButton(props: Props) {
  const [popup, setPopup] = useState<Window | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [inPage, setInPage] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (inPage) dialog.current?.showModal();
  }, [inPage]);

  const open = () => {
    // Opening or focusing a different window can end browser fullscreen.
    if (document.fullscreenElement) {
      setBlocked(false);
      setInPage(true);

      return;
    }
    if (popup && !popup.closed) {
      popup.focus();

      return;
    }
    const child = window.open(
      "",
      "_blank",
      "popup,width=1120,height=800,resizable=yes",
    );

    setBlocked(!child);
    if (!child) return;
    const doc = child.document;

    doc.title = "Explore grid · Diff";
    doc.documentElement.lang = "en";
    const meta = doc.createElement("meta");

    meta.name = "viewport";
    meta.content = "width=device-width, initial-scale=1";
    doc.head.append(meta);
    document.head
      .querySelectorAll('link[rel="stylesheet"],style')
      .forEach((style) => doc.head.append(style.cloneNode(true)));
    doc.documentElement.className = document.documentElement.className;
    setPopup(child);
  };

  useEffect(() => {
    if (!popup) return;
    const close = () => setPopup(null);
    const sync = new MutationObserver(() => {
      if (!popup.closed)
        popup.document.documentElement.className =
          document.documentElement.className;
    });

    sync.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    popup.addEventListener("pagehide", close);
    const dispose = () => popup.close();

    window.addEventListener("pagehide", dispose);

    return () => {
      sync.disconnect();
      window.removeEventListener("pagehide", dispose);
      popup.removeEventListener("pagehide", close);
      dispose();
    };
  }, [popup]);

  return (
    <>
      <button
        className="grid-link inline-flex items-center gap-1"
        title="Explore the full matrix"
        type="button"
        onClick={open}
      >
        Explore grid <ExternalLink size={13} />
      </button>
      {blocked && (
        <p className="text-sm text-muted" role="alert">
          Allow pop-ups for Diff to open the full grid.
        </p>
      )}
      {inPage &&
        createPortal(
          <dialog
            ref={dialog}
            aria-label="Explore grid"
            className="explorer-dialog"
            onClose={() => setInPage(false)}
          >
            <Explorer {...props} onBack={() => dialog.current?.close()} />
          </dialog>,
          document.body,
        )}
      {popup &&
        !popup.closed &&
        createPortal(<Explorer {...props} />, popup.document.body)}
    </>
  );
}

function Explorer({
  a,
  b,
  example,
  points,
  count,
  picture,
  onBack,
}: Props & { onBack?: () => void }) {
  const frame = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState<number | null>(DEFAULT_CELL);
  const [center, setCenter] = useState<Point | null>(null);
  const [inspect, setInspect] = useState<Selection | null>(null);
  const toggleInspect = (next: Selection | null) => {
    setInspect((current) =>
      current?.x === next?.x && current?.y === next?.y ? null : next,
    );
  };
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    start: Point;
    moved: boolean;
  } | null>(null);
  const point = picture ? (picture.point ?? { x: 0, y: 0 }) : points[count];
  const { width, height } = size;
  const fit = fitCell(a.length, b.length, width, height);
  const cell = scale ?? fit;
  const clamp = ({ x, y }: Point) => ({
    x: Math.min(a.length, Math.max(0, x)),
    y: Math.min(b.length, Math.max(0, y)),
  });
  const initial = () =>
    clamp({
      x:
        a.length * cell < width - 48
          ? a.length / 2
          : Math.max(width / 2 / cell - 0.6, point.x),
      y:
        b.length * cell < height - 48
          ? b.length / 2
          : Math.max(height / 2 / cell - 0.6, point.y),
    });
  const focus =
    center ??
    (scale === null ? { x: a.length / 2, y: b.length / 2 } : initial());
  const left = focus.x * cell - width / 2,
    top = focus.y * cell - height / 2;
  const columnLabelWidth = String(a.length).length * 8 + 8;
  const spacing = cell < 6 ? Math.max(32, columnLabelWidth) : 0;
  const columns = visibleIndices(a.length, left, width, cell, spacing);
  const rows = visibleIndices(b.length, top, height, cell, spacing);

  useLayoutEffect(() => {
    const el = frame.current!;
    // Observe in the popup's own rendering cycle, even when Explain is in the background.
    const popup = el.ownerDocument.defaultView!;
    const observer = new popup.ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  const position = (n: number, offset: number) => n * cell - offset;
  const coords = (p: Point) => position(p.x, left) + "," + position(p.y, top);
  const { points: visible, start } = pathWindow(
    points,
    left / cell,
    top / cell,
    (left + width) / cell,
    (top + height) / cell,
  );
  const path = visible.map(coords);
  const segments = (lines: { from: Point; to: Point }[]) =>
    lines
      .filter(
        (s) =>
          s.to.x <= a.length &&
          s.to.y <= b.length &&
          s.from.x <= a.length &&
          s.from.y <= b.length,
      )
      .map((s) => "M" + coords(s.from) + "L" + coords(s.to))
      .join("");
  const pan = (dx: number, dy: number) =>
    setCenter((old) => {
      const current = old ?? focus;

      return clamp({ x: current.x + dx, y: current.y + dy });
    });
  const labels = (dim: "x" | "y") => {
    const horizontal = dim === "x";
    const items = horizontal ? a : b;
    const name = horizontal ? "Original" : "Revised";
    const span = Math.max(cell, spacing, horizontal ? columnLabelWidth : 20);
    const offset = horizontal ? left : top;
    const indices = visibleIndices(
      items.length,
      offset,
      horizontal ? width : height,
      cell,
      span,
    );
    const labelStart = (i: number) => position(i, offset) + (cell - span) / 2;

    return (
      <div className={horizontal ? "explorer-cols" : "explorer-rows"}>
        {indices.map((i) => (
          <button
            key={i}
            aria-label={name + " " + (i + 1)}
            aria-pressed={inspect?.[dim] === i}
            style={
              horizontal
                ? { left: labelStart(i), width: span }
                : { top: labelStart(i), height: span }
            }
            title={items[i]}
            type="button"
            onClick={() => toggleInspect({ [dim]: i })}
          >
            {example ? items[i] : i + 1}
          </button>
        ))}
      </div>
    );
  };
  const fitView = () => {
    setCenter(null);
    setScale(null);
  };
  const zoom = (next: number, dx = 0, dy = 0) => {
    if (next <= Math.min(fit, 24) && next < cell) {
      setCenter(null);
      setScale(fit > 24 ? 24 : null);

      return;
    }
    const limited = Math.min(88, next);
    // Keep the point under the cursor stationary as the cells change size.
    const shift = 1 / cell - 1 / limited;

    setCenter(clamp({ x: focus.x + dx * shift, y: focus.y + dy * shift }));
    setScale(limited);
  };
  const pinch = useEffectEvent((factor: number, x: number, y: number) => {
    const rect = frame.current!.getBoundingClientRect();

    zoom(cell * factor, x - rect.left - width / 2, y - rect.top - height / 2);
  });
  const scroll = useEffectEvent((dx: number, dy: number) =>
    pan(dx / cell, dy / cell),
  );

  useEffect(() => {
    const surface = frame.current!.parentElement!;
    let previousScale = 1;
    // Trackpad pinch arrives as a modified wheel event in Chromium and Firefox.
    // A non-passive listener keeps the browser from zooming the entire page.
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? surface.clientHeight
            : 1;

      if (event.ctrlKey || event.metaKey) {
        pinch(
          Math.exp((-event.deltaY * unit) / 100),
          event.clientX,
          event.clientY,
        );
      } else {
        scroll(event.deltaX * unit, event.deltaY * unit);
      }
    };
    // Safari reports cumulative scale from the start of each gesture.
    const gesture = (event: Event) => {
      event.preventDefault();
      const { scale, clientX, clientY } = event as MouseEvent & {
        scale: number;
      };

      if (event.type === "gesturestart") previousScale = 1;
      if (scale > 0 && event.type === "gesturechange") {
        pinch(scale / previousScale, clientX, clientY);
        previousScale = scale;
      }
    };

    surface.addEventListener("wheel", wheel, { passive: false });
    surface.addEventListener("gesturestart", gesture, { passive: false });
    surface.addEventListener("gesturechange", gesture, { passive: false });

    return () => {
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("gesturestart", gesture);
      surface.removeEventListener("gesturechange", gesture);
    };
  }, []);

  return (
    <main className="explorer">
      <header>
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              aria-label="Back to Explain"
              title="Back to Explain"
              type="button"
              onClick={onBack}
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <h1>Explore grid</h1>
            <span className="text-muted text-xs">
              {a.length.toLocaleString()} columns × {b.length.toLocaleString()}{" "}
              rows
            </span>
          </div>
        </div>
        <div className="explorer-tools">
          <button
            type="button"
            onClick={() =>
              setCenter(
                clamp({
                  x: Math.min(a.length / 2, width / (2 * cell) - 0.6),
                  y: Math.min(b.length / 2, height / (2 * cell) - 0.6),
                }),
              )
            }
          >
            Start
          </button>
          <button
            type="button"
            onClick={() =>
              setCenter(
                clamp({
                  x: Math.max(
                    a.length / 2,
                    a.length - width / (2 * cell) + 0.6,
                  ),
                  y: Math.max(
                    b.length / 2,
                    b.length - height / (2 * cell) + 0.6,
                  ),
                }),
              )
            }
          >
            End
          </button>
          <button
            aria-label="Center current step"
            title="Center current step"
            type="button"
            onClick={() => setCenter(clamp(point))}
          >
            <LocateFixed size={16} />
          </button>
          <button
            aria-label="Fit entire matrix"
            title="Fit entire matrix"
            type="button"
            onClick={fitView}
          >
            Fit
          </button>
          <button
            aria-label="Zoom out"
            disabled={cell <= Math.min(fit, 24) && center === null}
            type="button"
            onClick={() => zoom(cell <= 24 ? cell / 2 : cell - 4)}
          >
            <Minus size={15} />
          </button>
          <button
            title="Reset view"
            type="button"
            onClick={() => {
              setScale(DEFAULT_CELL);
              setCenter(null);
            }}
          >
            {cell < DEFAULT_CELL / 100
              ? "<1"
              : Math.round((100 * cell) / DEFAULT_CELL)}
            %
          </button>
          <button
            aria-label="Zoom in"
            disabled={cell >= 88}
            type="button"
            onClick={() => zoom(cell < 24 ? Math.min(24, cell * 2) : cell + 4)}
          >
            <Plus size={15} />
          </button>
        </div>
      </header>
      <div
        className="explorer-body"
        style={
          {
            "--inset-x": Math.max(0, -left) + "px",
            "--inset-y": Math.max(0, -top) + "px",
            "--end-x": Math.max(0, width + left - a.length * cell) + "px",
            "--end-y": Math.max(0, height + top - b.length * cell) + "px",
          } as React.CSSProperties
        }
      >
        <span className="axis-strip original-axis">Original</span>
        <span className="axis-strip revised-axis">Revised</span>
        {labels("x")}
        {labels("y")}
        <button
          ref={frame}
          aria-label="Full edit grid. Drag or use arrow keys to pan. Press Enter to inspect the center."
          className="explorer-plane"
          type="button"
          onClick={(event) => {
            if (event.detail === 0 && a.length && b.length)
              toggleInspect({
                x: Math.min(a.length - 1, Math.floor(focus.x)),
                y: Math.min(b.length - 1, Math.floor(focus.y)),
              });
          }}
          onKeyDown={(event) => {
            const delta: Record<string, number[]> = {
              ArrowLeft: [-1, 0],
              ArrowRight: [1, 0],
              ArrowUp: [0, -1],
              ArrowDown: [0, 1],
            };
            const move = delta[event.key];

            if (move) {
              event.preventDefault();
              pan(move[0], move[1]);
            }
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              start: focus,
              moved: false,
            };
          }}
          onPointerMove={(event) => {
            const d = drag.current;

            if (!d || event.pointerId !== d.id) return;
            const dx = event.clientX - d.x,
              dy = event.clientY - d.y;

            if (!d.moved && Math.hypot(dx, dy) < 3) return;
            d.moved = true;
            setCenter(
              clamp({ x: d.start.x - dx / cell, y: d.start.y - dy / cell }),
            );
          }}
          onPointerUp={(event) => {
            const d = drag.current;

            if (!d || d.moved || event.pointerId !== d.id) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const x = Math.floor((event.clientX - rect.left + left) / cell);
            const y = Math.floor((event.clientY - rect.top + top) / cell);

            toggleInspect(
              x >= 0 && y >= 0 && x < a.length && y < b.length
                ? { x, y }
                : null,
            );
          }}
        >
          <svg aria-hidden height="100%" width="100%">
            <rect
              fill="var(--surface)"
              height={b.length * cell}
              stroke="var(--separator)"
              width={a.length * cell}
              x={-left}
              y={-top}
            />
            {inspect?.x !== undefined && (
              <rect
                fill="var(--accent-soft)"
                height={b.length * cell}
                width={cell}
                x={position(inspect.x, left)}
                y={-top}
              />
            )}
            {inspect?.y !== undefined && (
              <rect
                fill="var(--accent-soft)"
                height={cell}
                width={a.length * cell}
                x={-left}
                y={position(inspect.y, top)}
              />
            )}
            {columns.map((i) => (
              <line
                key={i}
                stroke="var(--separator)"
                x1={position(i, left)}
                x2={position(i, left)}
                y1={-top}
                y2={position(b.length, top)}
              />
            ))}
            {rows.map((i) => (
              <line
                key={i}
                stroke="var(--separator)"
                x1={-left}
                x2={position(a.length, left)}
                y1={position(i, top)}
                y2={position(i, top)}
              />
            ))}
            {picture ? (
              <>
                {cell >= 3 &&
                  Array.from(picture.cells, ([key, match]) => {
                    const [x, y] = key.split(",").map(Number);
                    const px = position(x, left),
                      py = position(y, top);

                    if (
                      px + cell < 0 ||
                      py + cell < 0 ||
                      px > width ||
                      py > height
                    )
                      return null;

                    return (
                      <rect
                        key={key}
                        fill={
                          match
                            ? "var(--explain-same)"
                            : "var(--explain-differ)"
                        }
                        height={cell - 2}
                        width={cell - 2}
                        x={px + 1}
                        y={py + 1}
                      />
                    );
                  })}
                <path
                  d={segments(picture.segments)}
                  fill="none"
                  opacity=".5"
                  stroke="var(--muted)"
                  strokeWidth={2}
                />
                <path
                  d={segments(picture.backSegments)}
                  fill="none"
                  stroke="var(--foreground)"
                  strokeWidth={4}
                />
              </>
            ) : (
              <>
                <polyline
                  fill="none"
                  points={path.join(" ")}
                  stroke="var(--muted)"
                  strokeDasharray="5 4"
                  strokeWidth={2}
                />
                <polyline
                  fill="none"
                  points={path
                    .slice(0, Math.max(0, count - start + 1))
                    .join(" ")}
                  stroke="var(--foreground)"
                  strokeWidth={3.5}
                />
              </>
            )}
            {point.x <= a.length && point.y <= b.length && (
              <circle
                cx={position(point.x, left)}
                cy={position(point.y, top)}
                fill="var(--surface)"
                r={6}
                stroke="var(--foreground)"
                strokeWidth={3}
              />
            )}
          </svg>
        </button>
      </div>
      <footer>
        {inspect ? (
          <>
            {inspect.x !== undefined && (
              <div>
                <strong>Original {inspect.x + 1}</strong>
                <p>{a[inspect.x] || "Blank line"}</p>
              </div>
            )}
            {inspect.y !== undefined && (
              <div>
                <strong>Revised {inspect.y + 1}</strong>
                <p>{b[inspect.y] || "Blank line"}</p>
              </div>
            )}
            <button
              aria-label="Close preview"
              type="button"
              onClick={() => setInspect(null)}
            >
              <X size={16} />
            </button>
          </>
        ) : (
          <span>
            Drag to pan · Pinch to zoom · Select a label or cell to inspect text
            {!picture && " · Dashed line shows the remaining path"}
          </span>
        )}
      </footer>
    </main>
  );
}
