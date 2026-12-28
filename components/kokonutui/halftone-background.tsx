"use client";

/**
 * @author: @dorianbaffier
 * @description: Halftone Background
 * @version: 1.1.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface HalftoneBackgroundProps
  extends Omit<ComponentProps<"div">, "children"> {
  className?: string;
  /** Content shown over the dots. Pass `null` for a bare background. */
  children?: ReactNode;
  /**
   * The photo to print as dots, best with a plain backdrop, which turns into
   * bare paper. It must be same-origin or served with CORS headers.
   */
  src?: string;
  /** Distance between dots, in px. */
  cell?: number;
  /** Screen angle in degrees; 45 is the classic print angle. */
  angle?: number;
  /** Show a loupe under the cursor that prints at twice the resolution. */
  loupe?: boolean;
}

// The loupe's radius in px, and how much finer its screen is.
const LOUPE = 110;
const LOUPE_DETAIL = 2.2;
// The loupe trails the cursor with this time constant, in seconds.
const LOUPE_LAG = 0.08;
// From this width (px) the photo stands beside the copy, not above it.
const WIDE = 672;
// A backdrop whose brightness varies less than this is left unprinted.
const PLAIN = 0.14;
const INTRO_MS = 900;
const DEFAULT_SRC =
  "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=1200&q=80&auto=format&fit=crop";

/** How much ink (0 to 1) a point takes, in px. */
type Field = (x: number, y: number) => number;

/**
 * Where the photo goes: the right side when wide, or down to the headline
 * (`copyTop`) when narrow, so the ink never runs under the words.
 */
function photoBox(width: number, height: number, copyTop: number) {
  if (width >= WIDE) {
    return { x: width * 0.42, y: 0, w: width * 0.58, h: height };
  }
  const h = Math.min(Math.max(copyTop, height * 0.35), height * 0.62);
  return { x: 0, y: 0, w: width, h };
}

/**
 * The darkest and the lightest tone to print between. The top row tells
 * whether the backdrop is plain; if it is, it becomes the white of the paper.
 */
function levels(tones: Float32Array, w: number) {
  const sorted = Float32Array.from(tones).sort();
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const high = sorted[Math.floor(sorted.length * 0.98)];
  const top = tones.slice(0, w * 4).sort();
  const from = top[Math.floor(top.length * 0.03)];
  const to = top[Math.floor(top.length * 0.97)];
  const plain = to - from < PLAIN && from > low + 0.2;
  return { low, high: Math.max(plain ? from * 0.96 : high, low + 0.1) };
}

/**
 * The photo, drawn to cover its box and read for how dark it is, or for how
 * bright when printing light ink on a dark page.
 */
function photoField(
  image: HTMLImageElement,
  width: number,
  height: number,
  copyTop: number,
  light: boolean
): Field | null {
  const scale = 0.5;
  const box = photoBox(width, height, copyTop);
  const w = Math.max(1, Math.round(box.w * scale));
  const h = Math.max(1, Math.round(box.h * scale));
  const ctx = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  const fit = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * fit;
  const dh = image.naturalHeight * fit;
  // See-through parts of a picture print as paper.
  ctx.fillStyle = light ? "black" : "white";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    // A cross-origin image without CORS can't be read.
    return null;
  }
  const tones = new Float32Array(w * h);
  for (let i = 0; i < tones.length; i++) {
    const k = i * 4;
    tones[i] =
      (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255;
  }
  const { low, high } = levels(tones, w);
  return (x, y) => {
    const i = Math.round((x - box.x) * scale);
    const j = Math.round((y - box.y) * scale);
    if (i < 0 || j < 0 || i >= w || j >= h) {
      return 0;
    }
    const tone = (tones[j * w + i] - low) / (high - low);
    const ink = Math.min(1, Math.max(0, light ? tone : 1 - tone));
    // A little less ink in the darks, or a black coat prints as one blot.
    return ink ** 1.6;
  };
}

/**
 * Add a rotated grid of dots to the current path, sized by `field`.
 * `grow` scales each dot (0 to 1) for the intro.
 */
function screen(
  ctx: CanvasRenderingContext2D,
  field: Field,
  options: {
    width: number;
    height: number;
    cell: number;
    angle: number;
    grow?: (x: number, y: number) => number;
  }
) {
  const { width, height, cell, angle, grow } = options;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const reach = Math.hypot(width, height) / 2 + cell;
  const n = Math.ceil(reach / cell);
  const ox = width / 2;
  const oy = height / 2;
  const max = cell * 0.5 * 1.18;
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const x = ox + (i * c - j * s) * cell;
      const y = oy + (i * s + j * c) * cell;
      if (x < -cell || y < -cell || x > width + cell || y > height + cell) {
        continue;
      }
      const r = max * Math.sqrt(field(x, y)) * (grow ? grow(x, y) : 1);
      if (r > 0.25) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
  }
}

/** Calls back when the window moves to a screen with another pixel ratio. */
function watchPixelRatio(onChange: () => void) {
  let query: MediaQueryList | null = null;
  const changed = () => {
    watch();
    onChange();
  };
  const watch = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", changed, { once: true });
  };
  watch();
  return () => query?.removeEventListener("change", changed);
}

export default function HalftoneBackground({
  className,
  children,
  src = DEFAULT_SRC,
  cell = 6,
  angle = 45,
  loupe = true,
  ref,
  ...props
}: HalftoneBackgroundProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const [own, setOwn] = useState<string | null>(null);
  const photo = own ?? src;

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!(root && canvas && ctx && inkRef.current)) {
      return;
    }
    const inkEl = inkRef.current;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const pitch = Math.max(cell, 4);
    const theta = (angle * Math.PI) / 180;

    // The full print, drawn once per size or theme, then copied each frame.
    const base = document.createElement("canvas");
    const baseCtx = base.getContext("2d");
    const probe = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });
    if (!(baseCtx && probe)) {
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let field: Field | null = null;
    const image = new Image();
    let ink = "";
    let invert = false;
    let raf = 0;
    let last = 0;
    let visible = true;
    let introStart = reduceMotion ? -1 : 0;
    const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0, target: 0, placed: false };

    const readTheme = () => {
      const color = getComputedStyle(inkEl).color;
      // Light ink means a dark page: print the light, not the shadow, so
      // the picture still reads the right way round. Read through a 1px
      // canvas, which understands any CSS color, oklch included.
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = color;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
      const key = `${color}|${light}`;
      if (key === ink) {
        return false;
      }
      ink = key;
      invert = light;
      return true;
    };

    const introGrow = (now: number) => {
      if (introStart === 0) {
        // Waiting to scroll into view: nothing printed yet.
        return () => 0;
      }
      if (introStart < 0) {
        return undefined;
      }
      const t = (now - introStart) / INTRO_MS;
      // A diagonal sweep, each dot easing out as the front passes it.
      return (x: number, y: number) => {
        const front = t * 1.5 - (x + y) / (width + height);
        const k = Math.min(Math.max(front * 3, 0), 1);
        return 1 - (1 - k) ** 3;
      };
    };

    const renderBase = (now = performance.now()) => {
      if (!field) {
        return;
      }
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseCtx.clearRect(0, 0, width, height);
      baseCtx.fillStyle = getComputedStyle(inkEl).color;
      baseCtx.beginPath();
      screen(baseCtx, field, {
        width,
        height,
        cell: pitch,
        angle: theta,
        grow: introGrow(now),
      });
      baseCtx.fill();
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      if (!field || lens.r < 1) {
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Under the loupe: clear the coarse print, then print finer.
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2);
      ctx.clip();
      ctx.clearRect(lens.x - lens.r, lens.y - lens.r, lens.r * 2, lens.r * 2);
      ctx.fillStyle = getComputedStyle(inkEl).color;
      ctx.beginPath();
      const size = lens.r * 2 + pitch;
      const fine = pitch / LOUPE_DETAIL;
      ctx.translate(lens.x - size / 2, lens.y - size / 2);
      const local: Field = (x, y) =>
        (field as Field)(x + lens.x - size / 2, y + lens.y - size / 2);
      screen(ctx, local, {
        width: size,
        height: size,
        cell: fine,
        angle: theta,
      });
      ctx.fill();
      ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = getComputedStyle(inkEl).color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    // While the photo is on its way, nothing is printed until it lands or fails.
    let waiting = true;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      if (waiting || rect.width < 2 || rect.height < 2) {
        return;
      }
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      base.width = canvas.width;
      base.height = canvas.height;
      const headline = root.querySelector("h1, h2, h3");
      const copyTop = headline
        ? headline.getBoundingClientRect().top - rect.top - 12
        : height;
      field =
        image.naturalWidth > 0
          ? photoField(image, width, height, copyTop, invert)
          : null;
      renderBase();
      draw();
    };

    /** Draws the intro where it is by now. False once it's over. */
    const playIntro = (now: number) => {
      if (introStart <= 0) {
        return false;
      }
      const over = now - introStart > INTRO_MS * 1.6;
      if (over) {
        introStart = -1;
      }
      renderBase(now);
      return !over;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || waiting) {
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      let busy = playIntro(now);
      const k = 1 - Math.exp(-dt / LOUPE_LAG);
      lens.x += (lens.tx - lens.x) * k;
      lens.y += (lens.ty - lens.y) * k;
      // The loupe opens and closes quickly, and never from nothing.
      lens.r += (lens.target - lens.r) * (1 - Math.exp(-dt / 0.06));
      if (lens.target === 0 && lens.r < LOUPE * 0.4) {
        lens.r = 0;
      }
      busy ||=
        Math.abs(lens.tx - lens.x) + Math.abs(lens.ty - lens.y) > 0.3 ||
        Math.abs(lens.target - lens.r) > 0.3;
      draw();
      if (busy) {
        raf = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    readTheme();
    canvas.style.opacity = "1";

    image.crossOrigin = "anonymous";
    image.decoding = "async";
    const land = () => {
      waiting = false;
      if (introStart > 0) {
        introStart = performance.now();
      }
      build();
      start();
    };
    image.onload = land;
    image.onerror = land;
    image.src = photo;

    let size = "";
    const resizeObserver = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
      if (next !== size) {
        size = next;
        build();
      }
    });
    resizeObserver.observe(canvas);
    const unwatchRatio = watchPixelRatio(build);

    // A tab coming back must not wake a background that's scrolled away.
    let onScreen = true;
    const intersection = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        visible = onScreen && document.visibilityState === "visible";
        // A third of it, or of the screen when it is taller than that.
        const screenful = (entry.rootBounds?.height ?? 0) * 0.3;
        if (
          visible &&
          introStart === 0 &&
          (entry.intersectionRatio > 0.3 ||
            entry.intersectionRect.height > screenful)
        ) {
          introStart = performance.now();
        }
        start();
      },
      { threshold: [0, 0.01, 0.02, 0.04, 0.07, 0.12, 0.2, 0.3] }
    );
    intersection.observe(root);
    const onVisibility = () => {
      visible = onScreen && document.visibilityState === "visible";
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Follow light and dark mode without asking the app for a theme. Only
    // checked while the background is on screen.
    const themeTimer = window.setInterval(() => {
      if (!visible) {
        return;
      }
      if (readTheme()) {
        build();
      }
    }, 500);

    const place = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      lens.tx = event.clientX - rect.left;
      lens.ty = event.clientY - rect.top;
      if (!lens.placed || reduceMotion) {
        lens.x = lens.tx;
        lens.y = lens.ty;
        lens.placed = true;
      }
      lens.target = LOUPE;
      if (reduceMotion) {
        lens.r = LOUPE;
      }
      start();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse" || event.buttons) {
        place(event);
      }
    };
    const onHide = () => {
      lens.target = 0;
      lens.placed = false;
      if (reduceMotion) {
        lens.r = 0;
      }
      start();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        onHide();
      }
    };
    if (loupe) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerdown", place);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onHide);
      root.addEventListener("pointerleave", onHide);
    }

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      unwatchRatio();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(themeTimer);
      image.onload = null;
      image.onerror = null;
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", place);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onHide);
      root.removeEventListener("pointerleave", onHide);
    };
  }, [photo, cell, angle, loupe]);

  // A picked photo lives in memory until the next one, or until we leave.
  useEffect(
    () => () => {
      if (own) {
        URL.revokeObjectURL(own);
      }
    },
    [own]
  );

  return (
    <div
      {...props}
      className={cn(
        "@container relative flex min-h-[560px] w-full touch-pan-y items-center overflow-hidden bg-pink-400 text-zinc-950",
        className
      )}
      ref={rootRef}
    >
      {/* The ink is the text color, so one class sets both. */}
      <span className="hidden" ref={inkRef} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <canvas
          className="h-full w-full opacity-0 transition-opacity duration-300 ease-out"
          ref={canvasRef}
        />
      </div>
      {children === undefined ? (
        <DefaultContent
          onPick={(file) => setOwn(URL.createObjectURL(file))}
          picked={own !== null}
        />
      ) : (
        children
      )}
    </div>
  );
}

function DefaultContent({
  picked,
  onPick,
}: {
  picked: boolean;
  onPick: (file: File) => void;
}) {
  return (
    <div className="pointer-events-none relative @2xl:mx-0 mx-auto flex @2xl:max-w-[46%] max-w-md flex-col @2xl:items-start items-center gap-4 self-end @2xl:self-center px-6 @2xl:pb-0 pb-10 @2xl:pl-12 @2xl:text-left text-center">
      <h2 className="font-semibold @2xl:text-5xl @4xl:text-6xl @sm:text-4xl text-3xl tracking-[-0.04em]">
        {picked ? "Yours, in dots." : "Good boy, printed."}
      </h2>
      <p className="max-w-xs text-balance text-base">
        Any photo as print dots. Hover it to look closer through the loupe.
      </p>
      <label className="pointer-events-auto mt-1 inline-flex h-11 cursor-pointer items-center rounded-full bg-zinc-950 px-5 font-medium text-sm text-white transition-colors duration-150 hover:bg-zinc-800 has-focus-visible:outline-2 has-focus-visible:outline-zinc-950 has-focus-visible:outline-offset-2">
        Try your own photo
        <input
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              onPick(file);
            }
          }}
          type="file"
        />
      </label>
    </div>
  );
}
