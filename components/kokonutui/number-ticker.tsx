"use client";

/**
 * @author: @dorianbaffier
 * @description: Number Ticker
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

const ROWS = 7;
/** Empty space above and below the digits, in dots. */
const MARGIN = 1.5;

const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00010", "00100", "00100", "00100"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "€": ["00111", "01000", "11110", "01000", "11110", "01000", "00111"],
  "£": ["00110", "01001", "01000", "11100", "01000", "01000", "11111"],
  "%": ["11001", "11001", "00010", "00100", "01000", "10011", "10011"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "+": ["000", "000", "010", "111", "010", "000", "000"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  ",": ["0", "0", "0", "0", "0", "1", "1"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  " ": ["0", "0", "0", "0", "0", "0", "0"],
};

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The seat it belongs to. */
  tx: number;
  ty: number;
  /** Seconds before it sets off. */
  wait: number;
  /** 1 while it travels, cooling to 0 once seated. */
  heat: number;
  size: number;
  leaving: boolean;
}

type Seat = [x: number, y: number];

const seatKey = (x: number, y: number) => `${x},${y}`;

/** Which dots of the board a text lights up, and how wide it is. */
function plot(text: string) {
  const seats: Seat[] = [];
  let width = 0;
  for (const char of text) {
    const glyph = GLYPHS[char] ?? GLYPHS[" "];
    glyph.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "1") {
          seats.push([width + x, y]);
        }
      });
    });
    width += glyph[0].length + 1;
  }
  return { seats, width: Math.max(1, width - 1) };
}

const newDot = (x: number, y: number, first: boolean): Dot => ({
  x: first ? x : x + (Math.random() - 0.5) * 3,
  y: first ? y : ROWS + 2 + Math.random() * 2,
  vx: 0,
  vy: 0,
  tx: x,
  ty: y,
  wait: first ? 0 : Math.random() * 0.15,
  heat: first ? 0 : 1,
  size: first ? 1 : 0,
  leaving: false,
});

/** Takes the free dot nearest to a seat out of the list. */
function takeNearest(free: Dot[], [x, y]: Seat) {
  let best = -1;
  let near = Number.POSITIVE_INFINITY;
  free.forEach((dot, i) => {
    const gap = (dot.x - x) ** 2 + (dot.y - y) ** 2;
    if (gap < near) {
      near = gap;
      best = i;
    }
  });
  return best < 0 ? undefined : free.splice(best, 1)[0];
}

/**
 * Gives every seat a dot. Dots already in the right place stay put, the
 * nearest spare ones walk over, and the rest leave or join from below.
 */
function reseat(dots: Dot[], seats: Seat[]) {
  const staying = dots.filter((dot) => !dot.leaving);
  const wanted = new Set(seats.map(([x, y]) => seatKey(x, y)));
  const taken = new Set<string>();
  const free: Dot[] = [];
  for (const dot of staying) {
    const key = seatKey(dot.tx, dot.ty);
    if (wanted.has(key) && !taken.has(key)) {
      taken.add(key);
    } else {
      free.push(dot);
    }
  }
  const joining: Dot[] = [];
  for (const seat of seats) {
    const [x, y] = seat;
    if (taken.has(seatKey(x, y))) {
      continue;
    }
    const dot = takeNearest(free, seat);
    if (dot) {
      Object.assign(dot, {
        tx: x,
        ty: y,
        heat: 1,
        wait: Math.random() * 0.22,
      });
    } else {
      joining.push(newDot(x, y, staying.length === 0));
    }
  }
  for (const dot of free) {
    Object.assign(dot, { leaving: true, heat: 1, ty: ROWS + 4, wait: 0 });
  }
  return [...dots, ...joining];
}

/** Puts every dot straight on its seat, with no travel. */
const settle = (dots: Dot[]) =>
  dots
    .filter((dot) => !dot.leaving)
    .map((dot) => ({ ...dot, x: dot.tx, y: dot.ty, heat: 0, size: 1 }));

function move(dot: Dot, dt: number) {
  if (dot.wait > 0) {
    dot.wait -= dt;
  } else {
    // Two half steps keep the spring steady when frames are slow.
    for (let half = 0; half < 2; half++) {
      const t = dt / 2;
      dot.vx += ((dot.tx - dot.x) * 78 - dot.vx * 12.5) * t;
      dot.vy += ((dot.ty - dot.y) * 78 - dot.vy * 12.5) * t;
      dot.x += dot.vx * t;
      dot.y += dot.vy * t;
    }
  }
  const away = Math.hypot(dot.tx - dot.x, dot.ty - dot.y);
  if (away < 0.12 && Math.hypot(dot.vx, dot.vy) < 2) {
    dot.heat = Math.max(0, dot.heat - dt * 2.2);
  }
  dot.size += ((dot.leaving ? 0 : 1) - dot.size) * Math.min(1, dt * 9);
}

const atRest = (dot: Dot) =>
  dot.heat === 0 &&
  dot.size > 0.995 &&
  Math.hypot(dot.tx - dot.x, dot.ty - dot.y) < 0.004;

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

interface Paint {
  columns: number;
  pitch: number;
  ink: string;
  color: string;
}

function draw(
  ctx: CanvasRenderingContext2D,
  dots: Dot[],
  { columns, pitch, ink, color }: Paint
) {
  const px = (x: number) => (x + 0.5) * pitch;
  const py = (y: number) => (y + MARGIN + 0.5) * pitch;
  ctx.clearRect(0, 0, columns * pitch, (ROWS + MARGIN * 2) * pitch);
  // The empty board.
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.1;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < columns; x++) {
      disc(ctx, px(x), py(y), pitch * 0.17);
    }
  }
  for (const dot of dots) {
    // A dot in a hurry is a little smaller.
    const rush = Math.min(0.35, Math.hypot(dot.vx, dot.vy) * 0.02);
    const radius = pitch * 0.45 * dot.size * (1 - rush);
    const alpha = dot.leaving ? dot.size : 1;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    disc(ctx, px(dot.x), py(dot.y), radius);
    if (dot.heat > 0) {
      ctx.globalAlpha = alpha * dot.heat;
      ctx.fillStyle = color;
      disc(ctx, px(dot.x), py(dot.y), radius);
    }
  }
  ctx.globalAlpha = 1;
}

/** Matches the canvas to its box. True when it had to change. */
function resize(canvas: HTMLCanvasElement) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth * dpr);
  const height = Math.round(canvas.clientHeight * dpr);
  if (canvas.width === width && canvas.height === height) {
    return false;
  }
  canvas.width = width;
  canvas.height = height;
  return true;
}

const DASHES = /[\u2212\u2013]/g;
const SPACES = /\s/g;

export interface NumberTickerProps
  extends Omit<ComponentProps<"div">, "children" | "color"> {
  /** The number on the board. Change it and the dots walk to the new one. */
  value?: number;
  /** Color of a dot while it travels. The number itself uses the text color. */
  color?: string;
  /** Width of the board in dots. It grows if the number needs more. */
  columns?: number;
  /** How the number is written: currency, percent, compact, decimals. */
  format?: Intl.NumberFormatOptions;
  /** Language the number is written in. */
  locale?: string;
}

/**
 * A number drawn in dots. When it changes, the same dots get up and walk to
 * their new seats: only the ones that have to move do, spare ones drop off
 * the board and missing ones come in from below.
 */
export default function NumberTicker({
  value = 1284,
  color = "#16a34a",
  columns = 26,
  format,
  locale = "en-US",
  className,
  style,
  ref,
  ...props
}: NumberTickerProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dots = useRef<Dot[]>([]);
  const lastInk = useRef("");
  const inView = useInView(root);
  const reduced = useReducedMotion();
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const text = new Intl.NumberFormat(locale, format).format(value);
  const board = text.replace(DASHES, "-").replace(SPACES, " ");
  const width = Math.max(columns, plot(board).width);

  useEffect(() => {
    const { seats, width: used } = plot(board);
    const left = Math.floor((width - used) / 2);
    const next = reseat(
      dots.current,
      seats.map(([x, y]) => [x + left, y])
    );
    dots.current = reduced ? settle(next) : next;
    lastInk.current = "";
  }, [board, width, reduced]);

  useAnimationFrame((_, ms) => {
    const el = canvas.current;
    const ctx = inView && el?.getContext("2d");
    if (!(el && ctx)) {
      return;
    }
    const ink = getComputedStyle(el).color;
    const resized = resize(el);
    // Nothing to redraw once every dot is seated.
    if (!resized && ink === lastInk.current && dots.current.every(atRest)) {
      return;
    }
    lastInk.current = ink;
    for (const dot of dots.current) {
      move(dot, Math.min(ms, 50) / 1000);
    }
    dots.current = dots.current.filter((d) => !(d.leaving && d.size < 0.04));
    draw(ctx, dots.current, {
      columns: width,
      pitch: el.width / width,
      ink,
      color,
    });
  });

  return (
    <div
      {...props}
      className={cn("relative w-full text-zinc-900 dark:text-white", className)}
      ref={root}
      style={{ aspectRatio: `${width} / ${ROWS + MARGIN * 2}`, ...style }}
    >
      <span className="sr-only">{text}</span>
      <div aria-hidden="true" className="absolute inset-0">
        <canvas className="size-full" ref={canvas} />
      </div>
    </div>
  );
}
