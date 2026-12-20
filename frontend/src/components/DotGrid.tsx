import { useEffect, useRef } from "react";

const STEP = 22;
const RADIUS = STEP * 8;

/** A fixed grid. Only the cells under the pointer and its previous position change. */
export function DotGrid({ quiet }: { quiet: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    const motion = window.matchMedia(
      "(prefers-reduced-motion: no-preference) and (any-hover: hover)",
    );
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    let strength = 0,
      active = false,
      frame = 0;

    // At rest, all dots share one path. The dark theme inverts the canvas in CSS.
    const paint = (
      left: number,
      top: number,
      right: number,
      bottom: number,
      force: number,
    ) => {
      ctx.clearRect(left, top, right - left, bottom - top);
      const still = new Path2D();

      for (let cy = top + STEP / 2; cy < bottom; cy += STEP) {
        for (let cx = left + STEP / 2; cx < right; cx += STEP) {
          const dx = cx - x,
            dy = cy - y;
          const weight =
            force *
            Math.max(0, 1 - (dx * dx + dy * dy) / (RADIUS * RADIUS)) ** 3;

          if (weight === 0) {
            still.moveTo(cx + 1, cy);
            still.arc(cx, cy, 1, 0, 2 * Math.PI);
            continue;
          }
          // Push dots outward, staying inside their cells even at full strength.
          ctx.globalAlpha = 0.17 + 0.38 * weight;
          ctx.beginPath();
          ctx.arc(
            cx + dx * weight * 0.18,
            cy + dy * weight * 0.18,
            1 + 0.5 * weight,
            0,
            2 * Math.PI,
          );
          ctx.fill();
        }
      }
      ctx.globalAlpha = 0.17;
      ctx.fill(still);
    };
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 2);
      const { clientWidth: w, clientHeight: h } = canvas;

      canvas.width = w * scale;
      canvas.height = h * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint(0, 0, w, h, strength);
    };

    const tick = () => {
      const prevX = x,
        prevY = y;

      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      strength += (Number(active) - strength) * 0.18;
      if (strength < 0.005) strength = 0;
      if (strength > 0.995) strength = 1;
      // Round outwards to whole cells so the edges never clip a dot.
      const start = (a: number, b: number) =>
        Math.floor(Math.min(a, b) / STEP) * STEP - RADIUS;
      const end = (a: number, b: number) =>
        Math.ceil(Math.max(a, b) / STEP) * STEP + RADIUS;

      paint(
        start(prevX, x),
        start(prevY, y),
        end(prevX, x),
        end(prevY, y),
        strength,
      );
      frame =
        strength !== Number(active) ||
        Math.abs(targetX - x) + Math.abs(targetY - y) > 0.1
          ? requestAnimationFrame(tick)
          : 0;
    };
    const move = (e: PointerEvent) => {
      if (!motion.matches || e.pointerType === "touch") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (strength === 0) {
        x = targetX;
        y = targetY;
      }
      active = true;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const reset = () => {
      active = false;
      if (!frame && strength) frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    motion.addEventListener("change", reset);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      motion.removeEventListener("change", reset);
    };
  }, []);

  return (
    <canvas ref={ref} aria-hidden className="dot-grid" data-quiet={quiet} />
  );
}
