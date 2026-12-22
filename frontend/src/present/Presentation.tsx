import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@heroui/react";

import { Cover, Contracts } from "./Contracts";
import { Alignment } from "./Alignment";
import { Algorithm } from "./Algorithm";
import { Performance } from "./Performance";
import { Demo } from "./Demo";

import { ThemeSwitch } from "@/components/theme-switch";
import { FullscreenSwitch } from "@/app/Header";
import "./stage.css";

const slides = [Cover, Contracts, Alignment, Algorithm, Performance, Demo];
const lengths = [6, 10, 14, 24, 15, 9];
const starts = lengths.map((_, i) =>
  lengths.slice(0, i).reduce((a, b) => a + b, 0),
);
const total = lengths.reduce((a, b) => a + b);
const slideAt = (position: number) =>
  starts.filter((start) => position >= start).length - 1;

function Timeline({
  position,
  seek,
}: {
  position: number;
  seek: (position: number) => void;
}) {
  const [preview, setPreview] = useState<number | null>(null);
  const lastScroll = useRef(-Infinity);
  const slide = slideAt(position);
  const describe = (value: number) => {
    const index = slideAt(value);

    return `Slide ${index + 1} · Step ${value - starts[index] + 1} of ${lengths[index]}`;
  };
  const percent = (value: number) => `${(100 * value) / (total - 1)}%`;

  return (
    <div className="timeline">
      <div className="meter">
        <div style={{ width: percent(position) }} />
        {starts.slice(1).map((start) => (
          <i key={start} style={{ left: percent(start) }} />
        ))}
      </div>
      <input
        aria-label="Presentation progress"
        aria-valuetext={describe(position)}
        max={total - 1}
        min={0}
        type="range"
        value={position}
        onChange={(event) => seek(event.currentTarget.valueAsNumber)}
        onPointerLeave={() => setPreview(null)}
        onPointerMove={(event) => {
          const { left, width } = event.currentTarget.getBoundingClientRect();
          const fraction = Math.min(
            1,
            Math.max(0, (event.clientX - left) / width),
          );

          setPreview(Math.round(fraction * (total - 1)));
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "touch") setPreview(null);
        }}
        onWheel={(event) => {
          if (event.ctrlKey || event.metaKey) return;
          const delta = event.deltaY || event.deltaX;
          const elapsed = event.timeStamp - lastScroll.current;

          lastScroll.current = event.timeStamp;
          if (!delta || elapsed < 160) return;
          const target = starts[slide + Math.sign(delta)];

          if (target !== undefined) seek(target);
          setPreview(null);
        }}
      />
      {preview !== null && (
        <span
          aria-hidden
          style={{ left: `clamp(6em, ${percent(preview)}, 100% - 6em)` }}
        >
          {describe(preview)}
        </span>
      )}
    </div>
  );
}

export default function Presentation() {
  const [position, set] = useState(0);
  const slide = slideAt(position);
  const step = position - starts[slide];
  const Scene = slides[slide];
  const navigate = useNavigate();
  const shell = useRef<HTMLDivElement>(null);
  const touch = useRef(0);
  const advance = () => set((p) => Math.min(total - 1, p + 1));
  const previous = () => set((p) => Math.max(0, p - 1));

  function exit() {
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
    navigate("/", { replace: true });
  }
  useEffect(() => {
    let timer: number;
    const root = shell.current!;
    const wake = () => {
      root.removeAttribute("data-idle");
      clearTimeout(timer);
      timer = window.setTimeout(() => root.setAttribute("data-idle", ""), 2800);
    };

    wake();
    const keys = (e: KeyboardEvent) => {
      wake();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (
        [" ", "enter"].includes(key) &&
        (e.target as Element).closest("button:focus-visible,a")
      )
        return;
      if (e.repeat) {
        e.preventDefault();

        return;
      }
      switch (key) {
        case "arrowright":
        case " ":
        case "enter":
          advance();
          break;
        case "arrowleft":
          previous();
          break;
        case "pagedown":
          if (slide < slides.length - 1) set(starts[slide + 1]);
          break;
        case "pageup":
          set(starts[Math.max(0, slide - 1)]);
          break;
        case "home":
          set(0);
          break;
        case "end":
          set(starts[starts.length - 1]);
          break;
        case "r":
          set(starts[slide]);
          break;
        case "f":
          root
            .querySelector<HTMLButtonElement>('[aria-label$="fullscreen"]')
            ?.click();
          break;
        case "escape":
          if (document.fullscreenElement) void document.exitFullscreen();
          else navigate("/", { replace: true });
          break;
        default:
          return;
      }
      e.preventDefault();
    };

    window.addEventListener("keydown", keys);
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, [slide, navigate]);

  return (
    <div ref={shell} className="deck" data-slide={slide} data-step={step}>
      <main
        key={slide}
        aria-label={`Slide ${slide + 1} of 6`}
        className="stage"
        onPointerDown={(e) => {
          touch.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (
            !e.isPrimary ||
            e.button !== 0 ||
            (e.target as Element).closest("a")
          )
            return;
          const dx = e.clientX - touch.current;

          if (dx > 45) previous();
          else advance();
        }}
      >
        <Scene step={step} />
      </main>
      <nav aria-label="Presentation controls">
        <Button
          isIconOnly
          aria-label="Previous step"
          isDisabled={!position}
          variant="ghost"
          onPress={previous}
        >
          <ChevronLeft size={19} />
        </Button>
        <span aria-live="polite">{slide + 1} / 6</span>
        <Button
          isIconOnly
          aria-label="Next step"
          isDisabled={position === total - 1}
          variant="ghost"
          onPress={advance}
        >
          <ChevronRight size={19} />
        </Button>
        <FullscreenSwitch />
        <ThemeSwitch />
        <Button
          isIconOnly
          aria-label="Exit presentation"
          variant="ghost"
          onPress={exit}
        >
          <X size={18} />
        </Button>
      </nav>
      <Timeline position={position} seek={set} />
    </div>
  );
}
