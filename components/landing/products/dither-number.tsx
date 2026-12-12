"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** 8×8 Bayer thresholds, 0-63, the same order DitherField uses. */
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

/** CSS px per pixel: finer than the field's 3, so small figures still read. */
const CELL = 2;
/** How long a figure takes to print, left to right. */
const PRINT_MS = 650;
/** How far the print's front leads, as a share of the figure's width. */
const PRINT_EDGE = 0.35;

const easeOut = (t: number) => 1 - (1 - t) ** 4;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Checkerboard at the cap height, solid from two thirds down. */
const toneAt = (y: number, top: number, bottom: number) =>
  0.55 + 0.45 * smoothstep(0, 0.66, (y - top) / (bottom - top));

/** How far a column has printed, 0 to 1, behind the print's soft front. */
const arrivedAt = (printed: number, front: number, across: number) =>
  printed >= 1 ? 1 : Math.min(1, Math.max(0, (front - across) / PRINT_EDGE));

/**
 * A figure set in the page's own type, then drawn in square pixels: solid at
 * the foot of the glyphs, thinning to a checkerboard at their top, like a
 * 1-bit print. The first time it scrolls into view it prints from left to
 * right, its pixels switching on in the Bayer order. Screen readers get the
 * plain text. Drawn whole for people who ask for reduced motion.
 */
export function DitherNumber({
  value,
  delay = 0,
  className,
}: {
  value: string;
  /** Milliseconds after it comes into view before it prints. */
  delay?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!(canvas && ctx)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d", { willReadFrequently: true });
    if (!maskCtx) {
      return;
    }
    let alpha: Uint8ClampedArray | null = null;
    let glyphTop = 0;
    let glyphBottom = 1;
    let glyphRight = 1;
    let printed = still.matches ? 1 : 0;
    let start = 0;
    let frame = 0;

    /** Sets the figure into the mask at the size that fits the box. */
    const set = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = mask.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = mask.height = Math.max(1, Math.round(rect.height * dpr));
      const style = getComputedStyle(canvas);
      const font = (size: number) =>
        `600 ${size}px ${style.fontFamily || "sans-serif"}`;
      let size = mask.height * 1.15;
      maskCtx.font = font(size);
      maskCtx.letterSpacing = `${-size * 0.04}px`;
      let metrics = maskCtx.measureText(value);
      const fit = Math.min(
        mask.height / metrics.actualBoundingBoxAscent,
        mask.width / metrics.width
      );
      if (fit < 1) {
        size *= fit;
        maskCtx.font = font(size);
        maskCtx.letterSpacing = `${-size * 0.04}px`;
        metrics = maskCtx.measureText(value);
      }
      const ascent = metrics.actualBoundingBoxAscent;
      const baseline = Math.round(ascent + (mask.height - ascent) / 2);
      maskCtx.clearRect(0, 0, mask.width, mask.height);
      maskCtx.fillStyle = "#000";
      maskCtx.fillText(value, metrics.actualBoundingBoxLeft, baseline);
      alpha = maskCtx.getImageData(0, 0, mask.width, mask.height).data;
      glyphTop = baseline - ascent;
      glyphBottom = baseline;
      glyphRight = Math.max(1, metrics.width);
    };

    const draw = () => {
      if (!alpha) {
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      const cell = Math.max(1, Math.round(CELL * dpr));
      const cols = Math.ceil(canvas.width / cell);
      const rows = Math.ceil(canvas.height / cell);
      const half = Math.floor(cell / 2);
      // The print's front, in figure widths from the left edge.
      const front = printed * (1 + PRINT_EDGE);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = getComputedStyle(canvas).color;
      for (let y = 0; y < rows; y++) {
        const py = Math.min(canvas.height - 1, y * cell + half);
        const tone = toneAt(py, glyphTop, glyphBottom);
        const row = BAYER[y % 8];
        for (let x = 0; x < cols; x++) {
          const px = Math.min(canvas.width - 1, x * cell + half);
          const inked = alpha[(py * canvas.width + px) * 4 + 3] >= 128;
          const arrived = arrivedAt(printed, front, px / glyphRight);
          if (inked && tone * arrived * 64 > row[x % 8]) {
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
      }
    };

    const tick = (now: number) => {
      printed = easeOut(Math.min(1, Math.max(0, (now - start) / PRINT_MS)));
      draw();
      frame = printed < 1 ? requestAnimationFrame(tick) : 0;
    };

    const print = () => {
      if (printed >= 1 || frame) {
        return;
      }
      start = performance.now() + delay;
      frame = requestAnimationFrame(tick);
    };

    let ready = false;
    const redraw = () => {
      if (!ready) {
        return;
      }
      set();
      draw();
    };

    // Prints once, the first time most of it is on screen.
    const view = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          view.disconnect();
          print();
        }
      },
      { threshold: 0.6 }
    );
    const size = new ResizeObserver(redraw);
    // The theme flips a class on <html>; redraw in the new ink.
    const theme = new MutationObserver(draw);

    // Set the figure only once the page's font has loaded, or it would be
    // drawn in the fallback face.
    document.fonts.ready.then(() => {
      ready = true;
      redraw();
      view.observe(canvas);
    });
    size.observe(canvas);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    return () => {
      ready = false;
      cancelAnimationFrame(frame);
      view.disconnect();
      size.disconnect();
      theme.disconnect();
    };
  }, [value, delay]);

  return (
    <span className={cn("relative block", className)}>
      <canvas
        aria-hidden
        className="absolute inset-0 size-full"
        ref={canvasRef}
      />
      <span className="sr-only">{value}</span>
    </span>
  );
}
