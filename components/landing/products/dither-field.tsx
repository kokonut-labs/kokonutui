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
/** The arrival: the pattern spreads out from the middle over this long. */
const INTRO_MS = 900;
/** How soft the spreading edge is, in clearing radii. */
const INTRO_EDGE = 0.35;

/** The site's strong ease-out, cubic-bezier(0.23, 1, 0.32, 1), close enough. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How far a pixel has arrived during the intro, 0 to 1. Behind the front it
 * shows at its full level; on the soft edge only its earliest Bayer
 * thresholds have switched on yet.
 */
const arrivedAt = (shown: number, front: number, reach: number) =>
  shown >= 1 ? 1 : Math.min(1, Math.max(0, (front - reach) / INTRO_EDGE));

/**
 * An ordered-dither field in square pixels, dense at the edges and clear in
 * an oval around its centre, so whatever sits in the middle reads as lit.
 * Pointed at, the clearing drifts toward the pointer and settles back when
 * it leaves. It draws in the element's text colour, so a text-* class sets
 * its ink in light and dark. With `intro`, it arrives by spreading out from
 * the middle, pixel by pixel in the Bayer order, as if the content laid over
 * it gave it off. Still, and drawn whole, for people who ask for reduced
 * motion.
 */
export function DitherField({
  shape = "clearing",
  intro = false,
  introDelay = 0,
  className,
}: {
  /** "fade" thins from the top edge down instead, and ignores the pointer. */
  shape?: "clearing" | "fade";
  /** Spread out from the middle on mount instead of appearing whole. */
  intro?: boolean;
  /** When the intro starts, in ms from the page's start. */
  introDelay?: number;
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
    // 0 to 1 across the intro; 1 is the field drawn whole.
    let shown = intro && !still.matches ? 0 : 1;
    // Counted from the page's start, so the field keeps time with the CSS
    // entrance around it even when hydration lands late; if it already
    // has, it starts at once.
    const introStart = Math.max(performance.now(), introDelay);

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
      // The intro's front, in clearing radii from the middle; past the
      // corners (about 1.6) once it has finished.
      const front = shown * (1.6 + INTRO_EDGE);
      for (let y = 0; y < rows; y++) {
        const row = BAYER[y % 8];
        for (let x = 0; x < cols; x++) {
          const reach = Math.hypot((x - cx) / rx, (y - cy) / ry);
          const level =
            shape === "fade"
              ? (1 - smoothstep(0, 1, y / rows)) * 0.6
              : smoothstep(0.75, 1.5, reach) * 0.6;
          if (level * arrivedAt(shown, front, reach) * 64 > row[x % 8]) {
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
      }
    };

    const tick = (now: number) => {
      at.x += (target.x - at.x) * FOLLOW;
      at.y += (target.y - at.y) * FOLLOW;
      if (shown < 1) {
        shown = easeOut(
          Math.min(1, Math.max(0, (now - introStart) / INTRO_MS))
        );
      }
      draw();
      const settled =
        shown >= 1 &&
        Math.abs(target.x - at.x) < 0.001 &&
        Math.abs(target.y - at.y) < 0.001;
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
    if (shown < 1) {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      theme.disconnect();
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
    };
  }, [shape, intro, introDelay]);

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
