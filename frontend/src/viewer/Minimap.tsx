import { useEffect, useRef, useState, type RefObject } from "react";

interface Marker {
  top: number;
  height: number;
  added: boolean;
  target: HTMLElement;
  index: number;
  preview: string;
}

interface Props {
  root: RefObject<HTMLElement | null>;
  jump: (index: number, target: HTMLElement) => void;
}

export function Minimap({ root, jump }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Marker[]>([]);
  const [hover, setHover] = useState<Marker | null>(null);

  useEffect(() => {
    const el = root.current;
    const bar = rail.current;
    const thumb = viewport.current;

    if (!el || !bar || !thumb) return;
    const updateWindow = () => {
      const rect = el.getBoundingClientRect();

      if (!rect.height) return;
      const toolbar = bar.parentElement?.getBoundingClientRect();
      const start = Math.max(
        0,
        ((toolbar?.bottom ?? 0) - rect.top) / rect.height,
      );
      const end = Math.min(1, (innerHeight - rect.top) / rect.height);

      thumb.style.top = start * 100 + "%";
      thumb.style.height = Math.max(0, end - start) * 100 + "%";
    };
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      let index = -1;
      const markers: Marker[] = [];

      if (rect.height)
        el.querySelectorAll<HTMLElement>("[data-edit]").forEach((target) => {
          if (target.dataset.change) index++;
          const box = target.getBoundingClientRect();

          if (!box.height) return;
          markers.push({
            top: ((box.top - rect.top) / rect.height) * 100,
            height: (box.height / rect.height) * 100,
            added: target.dataset.edit === "added",
            index,
            target,
            preview:
              target.dataset.preview ??
              target.textContent?.trim().slice(0, 240) ??
              "",
          });
        });
      setMarks(markers);
      setHover(null);
      updateWindow();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(schedule);

    resize.observe(el);
    resize.observe(bar);
    const observer = new MutationObserver((records) => {
      // Lazy page rendering adds and removes canvases without moving any bands.
      if (
        records.some(
          (r) =>
            r.type === "attributes" ||
            [...r.addedNodes, ...r.removedNodes].some(
              (node) => node.nodeName !== "CANVAS",
            ),
        )
      )
        schedule();
    });

    observer.observe(el, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-edit", "data-change"],
    });
    window.addEventListener("scroll", updateWindow, { passive: true });
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", updateWindow);
    };
  }, [root]);

  return (
    <div
      ref={rail}
      aria-label="Change minimap"
      className="map-rail"
      data-empty={!marks.length}
      role="group"
    >
      <div ref={viewport} className="map-viewport" />
      {marks.map((m, i) => {
        const label =
          (m.added ? "Added" : "Removed") + " · " + (m.preview || "Blank line");

        return (
          <button
            key={i}
            aria-label={label}
            className={m.added ? "map-add" : "map-remove"}
            style={{ top: m.top + "%", height: m.height + "%" }}
            tabIndex={i === 0 ? 0 : -1}
            type="button"
            onBlur={() => setHover(null)}
            onClick={() => {
              setHover(null);
              jump(m.index, m.target);
            }}
            onFocus={() => setHover(m)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              const neighbor =
                event.key === "ArrowDown"
                  ? event.currentTarget.nextElementSibling
                  : event.currentTarget.previousElementSibling;

              if (neighbor instanceof HTMLButtonElement)
                neighbor.focus({ preventScroll: true });
            }}
            onPointerEnter={() => setHover(m)}
            onPointerLeave={() => setHover(null)}
          />
        );
      })}
      {hover && (
        <div className="map-preview" style={{ top: hover.top + "%" }}>
          <strong>{hover.added ? "+ Added" : "− Removed"}</strong>
          <span>{hover.preview || "Blank line"}</span>
        </div>
      )}
    </div>
  );
}
