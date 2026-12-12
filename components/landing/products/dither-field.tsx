"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** 8×8 Bayer thresholds, 0-63: the order square pixels switch on in. */
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

/** CSS px per dither pixel. */
const CELL = 3;
/** How much of the way to the pointer the clearing moves each frame. */
const FOLLOW = 0.12;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * An ordered-dither field in square pixels, dense at the edges and clear in
 * an oval around its centre, so whatever sits in the middle reads as lit.
 * Pointed at, the clearing drifts toward the pointer and settles back when
 * it leaves. It draws in the element's text colour, so a text-* class sets
 * its ink in light and dark. Still for people who ask for reduced motion.
 */
export function DitherField({
  shape = "clearing",
  className,
}: {
  /** "fade" thins from the top edge down instead, and ignores the pointer. */
  shape?: "clearing" | "fade";
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && ctx)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    // The clearing's centre, as a fraction of the field.
    const at = { x: 0.5, y: 0.5 };
    const target = { x: 0.5, y: 0.5 };
    let frame = 0;

    const draw = () => {
      const cell = Math.max(1, Math.round(CELL * dpr));
      const cols = Math.ceil(canvas.width / cell);
      const rows = Math.ceil(canvas.height / cell);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = getComputedStyle(canvas).color;
      const cx = at.x * cols;
      const cy = at.y * rows;
      // An oval clearing, as wide as the field is: the line inside is wide.
      const rx = cols * 0.46;
      const ry = rows * 0.5;
      for (let y = 0; y < rows; y++) {
        const row = BAYER[y % 8];
        for (let x = 0; x < cols; x++) {
          const level =
            shape === "fade"
              ? (1 - smoothstep(0, 1, y / rows)) * 0.6
              : smoothstep(
                  0.75,
                  1.5,
                  Math.hypot((x - cx) / rx, (y - cy) / ry)
                ) * 0.6;
          if (level * 64 > row[x % 8]) {
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
      }
    };

    const tick = () => {
      at.x += (target.x - at.x) * FOLLOW;
      at.y += (target.y - at.y) * FOLLOW;
      draw();
      const settled =
        Math.abs(target.x - at.x) < 0.001 && Math.abs(target.y - at.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const aim = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      if (still.matches) {
        return;
      }
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      draw();
    };

    // The pointer is read on the field's parent, which holds the content
    // laid over it; the canvas itself takes no pointer events.
    const host = shape === "clearing" ? canvas.parentElement : null;
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      // A fifth of the way toward the pointer, so the clearing leans and the
      // line in the middle always stays clear.
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      aim(0.5 + (px - 0.5) * 0.2, 0.5 + (py - 0.5) * 0.2);
    };
    const onLeave = () => aim(0.5, 0.5);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    // The theme flips a class on <html>; redraw in the new ink.
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    host?.addEventListener("pointermove", onMove);
    host?.addEventListener("pointerleave", onLeave);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      theme.disconnect();
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
    };
  }, [shape]);

  return (
    <canvas
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 size-full",
        className
      )}
      ref={canvasRef}
    />
  );
}
