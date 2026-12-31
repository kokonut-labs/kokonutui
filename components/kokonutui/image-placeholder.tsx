"use client";

/**
 * @author: @kokonutui
 * @description: Image Placeholder
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCw } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Pixels: 48 colors stand in for each photo, so the page has its real colors
 * before a single image arrives. When one lands it develops square by square,
 * halving the pixel each time, and the caption clears the same way.
 */

export interface PlaceholderImage {
  id: string;
  src: string;
  title: string;
  place: string;
  /** 8 by 6 colors, three hex digits each, row by row. See `toColors`. */
  colors: string;
  /** Shortest time in ms before the photo shows. Only the demo needs it. */
  wait?: number;
}

export interface ImagePlaceholderProps extends ComponentProps<"div"> {
  images?: PlaceholderImage[];
  /** Shows a button that loads the photos again. */
  replay?: boolean;
}

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=900&h=675&fit=crop&fm=jpg&q=80`;

const PLACES: PlaceholderImage[] = [
  {
    id: "braies",
    src: photo("1501785888041-af3ef285b470"),
    title: "Lago di Braies",
    place: "Dolomites, Italy",
    colors:
      "76489a8bd8bd9bd9bd9bd9bd975a86aabbde9ab89a9ab667653a969875576675565555535767975985aa3993984995983864975876a95a96a97ba6a92763864876986a86a87a8799",
    wait: 1500,
  },
  {
    id: "inari",
    src: photo("1478436127897-769e1b3f0f36"),
    title: "Fushimi Inari",
    place: "Kyoto, Japan",
    colors:
      "611921a31a32b32b42a43943921921a21c42c42c53b42b43921a21b21921a32b42b32b53921921821611622b31d42e5371121222366788a533c42e53112223567789789344422c53",
    wait: 2300,
  },
  {
    id: "fuji",
    src: photo("1490806843957-31f4c9a91c65"),
    title: "Lake Kawaguchi",
    place: "Fuji, Japan",
    colors:
      "36928c28c18c18c17c27a35748c59d39d29d19e09e27b26969c6ae5ae4ae3ae2ae29d18c68b7be6be6be6be5ae5ad58b68b78b9bdcde9be7be7be58b34535717a18b07b17b27b568",
    wait: 3000,
  },
];

const COLS = 8;
const ROWS = 6;
/** Each step doubles the grid: 8, 16, 32, 64, 128 squares, then the photo. */
const STEPS = 5;
const DEVELOP_MS = 1300;
const TEXT_PX = 4;
// Order in which the 16 squares of a 4 by 4 block switch over.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const order = (x: number, y: number) =>
  (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;

function palette(colors: string) {
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS;
  const ctx = canvas.getContext("2d");
  for (let i = 0; ctx && i < COLS * ROWS; i++) {
    ctx.fillStyle = `#${colors.slice(i * 3, i * 3 + 3)}`;
    ctx.fillRect(i % COLS, Math.floor(i / COLS), 1, 1);
  }
  return canvas;
}

/**
 * Makes the `colors` string for a photo. Run it once per photo, when it is
 * uploaded, and store the result next to its address.
 */
export function toColors(image: CanvasImageSource) {
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return "";
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, COLS, ROWS);
  const { data } = ctx.getImageData(0, 0, COLS, ROWS);
  let colors = "";
  for (let i = 0; i < data.length; i += 4) {
    for (const channel of data.slice(i, i + 3)) {
      colors += Math.round(channel / 17).toString(16);
    }
  }
  return colors;
}

function shrink(img: HTMLImageElement, step: number) {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * 2 ** step;
  canvas.height = ROWS * 2 ** step;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

export default function ImagePlaceholder({
  images = PLACES,
  replay = images === PLACES,
  className,
  ...props
}: ImagePlaceholderProps) {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(0);
  const loading = done < images.length;
  return (
    <div
      {...props}
      className={cn("flex w-full flex-col items-center gap-6", className)}
    >
      <div
        aria-busy={loading}
        className="grid w-full max-w-[660px] grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4"
      >
        {images.map((place) => (
          <PixelPhoto
            key={`${run}-${place.id}`}
            onDone={() => setDone((n) => n + 1)}
            place={place}
          />
        ))}
      </div>
      {replay && (
        <button
          className="flex h-9 items-center gap-2 rounded-full px-3.5 font-medium text-[13px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:pointer-events-none disabled:text-zinc-400 dark:text-zinc-400 dark:disabled:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          disabled={loading}
          onClick={() => {
            setDone(0);
            setRun((n) => n + 1);
          }}
          type="button"
        >
          <RotateCw
            aria-hidden="true"
            className={cn("size-3.5", loading && "animate-spin")}
          />
          {loading ? "Loading" : "Load again"}
        </button>
      )}
    </div>
  );
}

interface Line {
  cols: number;
  rows: number;
  y: number;
}

/** One line of caption as squares, minus the ones that have cleared. */
function drawLine(
  ctx: CanvasRenderingContext2D,
  line: Line,
  p: number,
  now: number | null
) {
  for (let i = 0; i < line.cols * line.rows; i++) {
    const x = i % line.cols;
    const y = Math.floor(i / line.cols);
    const turn = order(x, y);
    if (p > 0 && p >= (x / line.cols) * 0.6 + turn * 0.4) {
      continue;
    }
    // A slow light passes through while waiting.
    const lit =
      now !== null && Math.sin(now / 420 - x * 0.16 - turn * 1.6) > 0.6;
    ctx.globalAlpha = lit ? 0.25 : 0.13;
    ctx.fillRect(
      x * TEXT_PX,
      line.y + y * TEXT_PX,
      TEXT_PX - 0.5,
      TEXT_PX - 0.5
    );
  }
}

/** Switches squares over to the next, finer version, one by one. */
function develop(
  ctx: CanvasRenderingContext2D,
  next: HTMLCanvasElement | HTMLImageElement,
  level: number,
  part: number
) {
  const cols = COLS * 2 ** level;
  const rows = ROWS * 2 ** level;
  const w = ctx.canvas.width / cols;
  const h = ctx.canvas.height / rows;
  const sw = next.width / cols;
  const sh = next.height / rows;
  for (let i = 0; i < cols * rows; i++) {
    const x = i % cols;
    const y = Math.floor(i / cols);
    if (order(x, y) < part) {
      const dx = Math.round(x * w);
      const dy = Math.round(y * h);
      const dw = Math.round((x + 1) * w) - dx;
      const dh = Math.round((y + 1) * h) - dy;
      ctx.drawImage(next, x * sw, y * sh, sw, sh, dx, dy, dw, dh);
    }
  }
}

/** Waiting: squares breathe a little, out of step with each other. */
function breathe(ctx: CanvasRenderingContext2D, now: number) {
  const w = ctx.canvas.width / COLS;
  const h = ctx.canvas.height / ROWS;
  for (let i = 0; i < COLS * ROWS; i++) {
    const x = i % COLS;
    const y = Math.floor(i / COLS);
    const a = Math.sin(now / 520 + order(x, y) * 6.3 + x * 0.5);
    ctx.fillStyle = a > 0 ? "#fff" : "#000";
    ctx.globalAlpha = Math.abs(a) * 0.09;
    ctx.fillRect(x * w, y * h, w + 1, h + 1);
  }
  ctx.globalAlpha = 1;
}

function PixelPhoto({
  place,
  onDone,
}: {
  place: PlaceholderImage;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    const mask = maskRef.current;
    const text = textRef.current;
    const ctx = canvas?.getContext("2d");
    const mtx = mask?.getContext("2d");
    if (!(canvas && ctx && mask && mtx && text)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    canvas.width = w;
    canvas.height = h;

    // The caption's bones: one row of squares per line, as wide as the line.
    const box = mask.getBoundingClientRect();
    mask.width = Math.round(box.width * dpr);
    mask.height = Math.round(box.height * dpr);
    const lines = Array.from(text.children).map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      const rows = Math.max(2, Math.round((r.height * 0.55) / TEXT_PX));
      return {
        cols: Math.ceil(r.width / TEXT_PX),
        rows,
        y: r.top - box.top + (r.height - rows * TEXT_PX) / 2,
      };
    });
    const ink = getComputedStyle(mask).color;

    const levels: (HTMLCanvasElement | HTMLImageElement)[] = [
      palette(place.colors),
    ];
    let landed = 0;
    let frame = 0;
    let lastTick = -1;

    const drawText = (p: number, now: number) => {
      mtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mtx.clearRect(0, 0, box.width, box.height);
      mtx.fillStyle = ink;
      for (const line of lines) {
        drawLine(mtx, line, p, still ? null : now);
      }
      mtx.globalAlpha = 1;
    };

    const drawPhoto = (p: number, now: number) => {
      const at = p * STEPS;
      const base = Math.min(Math.floor(at), levels.length - 1);
      const next = levels[base + 1];
      ctx.imageSmoothingEnabled = base >= STEPS;
      ctx.drawImage(levels[base], 0, 0, w, h);
      if (next && at > base) {
        ctx.imageSmoothingEnabled = base + 1 >= STEPS;
        develop(ctx, next, Math.min(base, 3), at - base);
      } else if (p === 0 && !still) {
        breathe(ctx, now);
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const p = landed
        ? Math.min(Math.max(now - landed, 0) / DEVELOP_MS, 1)
        : 0;
      // Steps, not a blur: about 24 drawings a second while waiting.
      const step = Math.floor(now / 42);
      if (!landed && step === lastTick) {
        return;
      }
      lastTick = step;
      drawPhoto(still && landed ? 1 : p, now);
      drawText(still && landed ? 1 : p * 1.25, now);
      if (landed && (p >= 1 || still)) {
        cancelAnimationFrame(frame);
        finish.current();
      }
    };
    frame = requestAnimationFrame(tick);

    const img = new Image();
    let timer = 0;
    const started = performance.now();
    img.onload = () => {
      const left = Math.max(
        (place.wait ?? 0) - (performance.now() - started),
        0
      );
      timer = window.setTimeout(() => {
        for (let step = 1; step < STEPS; step++) {
          levels.push(shrink(img, step));
        }
        levels.push(img);
        landed = performance.now();
        setReady(true);
      }, left);
    };
    // If the photo never comes, its colors stay and the caption still shows.
    img.onerror = () => {
      cancelAnimationFrame(frame);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(levels[0], 0, 0, w, h);
      mtx.clearRect(0, 0, mask.width, mask.height);
      setReady(true);
      finish.current();
    };
    img.src = place.src;
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
    };
  }, [place]);

  return (
    <figure className="m-0 min-w-0 last:max-sm:col-span-2">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] [figure:last-child>&]:max-sm:aspect-[16/10]">
        <canvas
          aria-label={ready ? place.title : `${place.title}, loading`}
          className="absolute inset-y-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 [figure:last-child>div>&]:max-sm:h-auto [figure:last-child>div>&]:max-sm:w-full"
          ref={canvasRef}
          role="img"
          style={{ aspectRatio: "4 / 3" }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-black/10 ring-inset dark:ring-white/10"
        />
      </div>
      <figcaption className="relative mt-3 px-1">
        <div
          className={cn(
            "transition-opacity duration-500",
            ready ? "opacity-100" : "opacity-0"
          )}
          ref={textRef}
        >
          <p className="truncate font-medium text-[14.5px] text-zinc-900 leading-5 dark:text-zinc-50">
            {place.title}
          </p>
          <p className="truncate text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
            {place.place}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-1 left-1"
        >
          <canvas
            className="h-full w-full text-zinc-900 dark:text-white"
            ref={maskRef}
          />
        </div>
      </figcaption>
    </figure>
  );
}
