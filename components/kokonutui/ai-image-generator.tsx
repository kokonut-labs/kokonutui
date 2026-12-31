"use client";

/**
 * @author: @kokonutui
 * @description: AI Image Generator
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Download, PenLine, RotateCw } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ImageRequest {
  prompt: string;
  /** The shape that was picked, such as "4:3". */
  aspectRatio: string;
  /** Aborted when Stop is pressed or the component goes away. */
  signal: AbortSignal;
}

export interface AIImageGeneratorProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Return the picture's address. Without it, four demo pictures answer. */
  onGenerate?: (request: ImageRequest) => Promise<string>;
  defaultPrompt?: string;
  /** Prompts offered under the frame. Pass an empty list for none. */
  suggestions?: string[];
  /** The shapes the corner snaps to, as width:height. */
  aspectRatios?: string[];
  defaultAspectRatio?: string;
  placeholder?: string;
}

type Phase = "writing" | "making" | "done";

const DEMO: Record<string, string> = {
  "A pink tulip on pink paper": "photo-1520763185298-1b434c919102",
  "A sailing boat alone under the Milky Way":
    "photo-1534447677768-be436bb09401",
  "A castle in the morning fog": "photo-1518709268805-4e9042af9f23",
  "A fox who has just seen me": "photo-1516934024742-b461fba47600",
};
const DEMO_PROMPTS = Object.keys(DEMO);
const ASPECT_RATIOS = ["1:1", "4:3", "3:2", "16:9"];

const CELL = 7; // px between dots
const DEMO_WAIT_MS = 2400;
const REVEAL_MS = 1700;
const TAU = Math.PI * 2;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";
// 32px to look at, 40px to hit.
const ICON_BUTTON = cn(
  "relative flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
  FOCUS
);

const toNumber = (aspectRatio: string) => {
  const [w, h] = aspectRatio.split(":").map(Number);
  return w / h || 1;
};

let demoTurn = 0;
const demoGenerate = ({ prompt, signal }: ImageRequest) =>
  new Promise<string>((resolve, reject) => {
    const known = DEMO[prompt] ? prompt : DEMO_PROMPTS[demoTurn++ % 4];
    const src = `https://images.unsplash.com/${DEMO[known]}?w=1200&q=80&auto=format&fit=crop`;
    // Fetched while you wait, so the reveal never waits on the network.
    new Image().src = src;
    const id = setTimeout(() => resolve(src), DEMO_WAIT_MS);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      reject(signal.reason);
    });
  });

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** How far each cell is from the nearest letter, in cells. */
function distanceFromInk(ink: Uint8ClampedArray, cols: number, rows: number) {
  const d = new Float32Array(cols * rows).fill(1e6);
  for (let i = 0; i < d.length; i++) {
    if (ink[i * 4 + 3] > 50) {
      d[i] = 0;
    }
  }
  const relax = (x: number, y: number, dx: number, dy: number) => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) {
      const i = y * cols + x;
      d[i] = Math.min(d[i], d[ny * cols + nx] + Math.hypot(dx, dy));
    }
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      relax(x, y, -1, 0);
      relax(x, y, 0, -1);
      relax(x, y, -1, -1);
      relax(x, y, 1, -1);
    }
  }
  for (let y = rows - 1; y >= 0; y--) {
    for (let x = cols - 1; x >= 0; x--) {
      relax(x, y, 1, 0);
      relax(x, y, 0, 1);
      relax(x, y, 1, 1);
      relax(x, y, -1, 1);
    }
  }
  return d;
}

const setFont = (ctx: CanvasRenderingContext2D, style: CSSStyleDeclaration) => {
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.letterSpacing = style.letterSpacing;
};

/** Breaks the prompt where the text field broke it. */
function breakLines(text: string, width: number, style: CSSStyleDeclaration) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) {
    return [text];
  }
  setFont(ctx, style);
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  w: number,
  h: number
) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** A dot's radius, as a share of its cell. `p` is how far the reveal is, null before it. */
function dotSize(d: number, t: number, p: number | null, far: number) {
  if (p === null) {
    // Rings leave the letters and thin out on the way. Under the letters the
    // dots wait, so the words stay readable.
    const reach = Math.min(1, t / 700) * 22;
    return d > 0 && d < reach
      ? Math.max(0, Math.sin(d * 0.62 - t / 210)) * 0.34 * (1 - d / 23)
      : 0;
  }
  const front = (1 - (1 - p) ** 2) * (far + 12);
  const letter = d === 0 ? 0.5 * (1 - p) : 0;
  return Math.max(letter, Math.min(0.78, (front - d) * 0.14));
}

/**
 * Draws the wait and the reveal: the letters send out rings of dots while the
 * model works, then the picture spreads out of them.
 */
function createScene(
  canvas: HTMLCanvasElement,
  field: HTMLTextAreaElement,
  text: string,
  still: boolean
) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const ctx = canvas.getContext("2d");
  const ink = small.getContext("2d");
  if (!(ctx && ink && cols && rows)) {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  const style = getComputedStyle(field);
  const { color } = style;
  const lineHeight = Number.parseFloat(style.lineHeight);
  const lines = breakLines(text, field.clientWidth, style);
  const top = (height - lines.length * lineHeight) / 2;
  const write = (c: CanvasRenderingContext2D) => {
    setFont(c, style);
    c.textAlign = "center";
    c.textBaseline = "middle";
    lines.forEach((line, i) => {
      c.fillText(line, width / 2, top + (i + 0.5) * lineHeight);
    });
  };
  ink.scale(1 / CELL, 1 / CELL);
  write(ink);
  const dist = distanceFromInk(
    ink.getImageData(0, 0, cols, rows).data,
    cols,
    rows
  );
  const far = dist.reduce((a, b) => Math.max(a, b), 0);

  const dots = (t: number, p: number | null) => {
    ctx.beginPath();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const r = dotSize(dist[y * cols + x], t, p, far) * CELL;
        if (r > 0.2) {
          const cx = (x + 0.5) * CELL;
          const cy = (y + 0.5) * CELL;
          ctx.moveTo(cx + r, cy);
          ctx.arc(cx, cy, r, 0, TAU);
        }
      }
    }
    ctx.fill();
  };

  return (t: number, image: HTMLImageElement | null, p: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    if (!still) {
      dots(t, image ? p : null);
    }
    // The sharp letters hand over to their own dots.
    ctx.globalAlpha = image ? Math.max(0, 1 - p / 0.3) : 1;
    write(ctx);
    if (image) {
      ctx.globalCompositeOperation = still ? "source-over" : "source-atop";
      ctx.globalAlpha = Math.min(1, p * 6);
      drawCover(ctx, image, width, height);
    }
  };
}

async function save(src: string, name: string) {
  const link = document.createElement("a");
  try {
    const blob = await (await fetch(src)).blob();
    link.href = URL.createObjectURL(blob);
    link.download = name;
  } catch {
    // Another site's picture that can't be fetched opens in a tab instead.
    link.href = src;
    link.target = "_blank";
    link.rel = "noopener";
  }
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function AIImageGenerator({
  onGenerate = demoGenerate,
  defaultPrompt = onGenerate === demoGenerate ? DEMO_PROMPTS[0] : "",
  suggestions = onGenerate === demoGenerate ? DEMO_PROMPTS : [],
  aspectRatios = ASPECT_RATIOS,
  defaultAspectRatio = "4:3",
  placeholder = "Describe a picture",
  className,
  ...props
}: AIImageGeneratorProps) {
  const [phase, setPhase] = useState<Phase>("writing");
  const [text, setText] = useState(defaultPrompt);
  const [ratio, setRatio] = useState(() => toNumber(defaultAspectRatio));
  const [dragging, setDragging] = useState(false);
  const [picture, setPicture] = useState("");
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const redo = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ y: number; h: number } | null>(null);
  const generator = useRef(onGenerate);
  useEffect(() => {
    generator.current = onGenerate;
  });

  const shapes = aspectRatios.map((label) => ({
    label,
    value: toNumber(label),
  }));
  const nearest = shapes.reduce((a, b) =>
    Math.abs(b.value - ratio) < Math.abs(a.value - ratio) ? b : a
  );
  const values = shapes.map((s) => s.value);
  const prompt = text.trim();
  const writing = phase === "writing";

  useEffect(() => {
    const el = frame.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The text sits in the middle of the frame and grows from there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again when the text or the frame changes
  useEffect(() => {
    const el = field.current;
    if (el) {
      el.style.height = "0px";
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [text, width]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: one run per picture, with the prompt and shape it started from
  useEffect(() => {
    if (phase !== "making" || !canvas.current || !field.current) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = createScene(canvas.current, field.current, text, still);
    const abort = new AbortController();
    const started = performance.now();
    let image: HTMLImageElement | null = null;
    let landed = 0;
    let id = 0;

    const tick = (now: number) => {
      const p = image ? Math.min(1, (now - landed) / REVEAL_MS) : 0;
      draw?.(now - started, image, p);
      if (p === 1) {
        setPhase("done");
      } else {
        id = requestAnimationFrame(tick);
      }
    };
    id = requestAnimationFrame(tick);

    const run = async () => {
      try {
        const src = await generator.current({
          prompt,
          aspectRatio: nearest.label,
          signal: abort.signal,
        });
        const loaded = await loadImage(src);
        if (!abort.signal.aborted) {
          setPicture(src);
          landed = performance.now();
          image = loaded;
        }
      } catch {
        if (!abort.signal.aborted) {
          setFailed(true);
          setPhase("writing");
        }
      }
    };
    run();
    return () => {
      cancelAnimationFrame(id);
      abort.abort();
    };
  }, [phase]);

  // The control you pressed goes away with each phase. Focus moves to the one
  // that takes its place, unless you have gone elsewhere.
  useEffect(() => {
    if (document.activeElement !== document.body) {
      return;
    }
    if (phase === "done") {
      redo.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const generate = () => {
    if (prompt) {
      setFailed(false);
      setPhase("making");
      main.current?.focus({ preventScroll: true });
    }
  };
  const edit = () => {
    setPhase("writing");
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      generate();
    }
  };

  // The corner sets the shape: the frame follows the hand, then settles on
  // the nearest ratio.
  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, h: width / ratio };
    setDragging(true);
  };
  const onMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current) {
      const h = Math.max(1, drag.current.h + event.clientY - drag.current.y);
      const least = Math.min(...values) * 0.96;
      const most = Math.max(...values) * 1.06;
      setRatio(Math.max(least, Math.min(most, width / h)));
    }
  };
  const onRelease = () => {
    if (drag.current) {
      drag.current = null;
      setDragging(false);
      setRatio(nearest.value);
    }
  };
  const onCornerKey = (event: KeyboardEvent) => {
    const by = {
      ArrowUp: 1,
      ArrowRight: 1,
      ArrowDown: -1,
      ArrowLeft: -1,
    }[event.key];
    if (by) {
      event.preventDefault();
      const sorted = [...values].sort((a, b) => a - b);
      const at = sorted.indexOf(nearest.value) + by;
      setRatio(sorted[Math.max(0, Math.min(sorted.length - 1, at))]);
    }
  };

  const others = suggestions.filter((s) => s !== prompt);

  return (
    <div
      className={cn("mx-auto w-full max-w-[560px]", className)}
      data-state={phase}
      {...props}
    >
      <div className="rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
        <div
          className={cn(
            "relative overflow-hidden rounded-[20px] bg-zinc-50 dark:bg-zinc-950/50",
            !dragging &&
              "transition-[aspect-ratio] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          )}
          ref={frame}
          style={{ aspectRatio: ratio }}
        >
          {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a drawing that takes no focus */}
          <canvas
            aria-hidden="true"
            className={cn(
              "absolute inset-0 size-full",
              phase !== "making" && "invisible"
            )}
            ref={canvas}
          />
          {phase === "done" ? (
            // biome-ignore lint/performance/noImgElement: a generated picture can come from any host
            <img
              alt={prompt}
              className="absolute inset-0 size-full object-cover"
              height={900}
              src={picture}
              width={1200}
            />
          ) : null}
          <div
            className={cn(
              "@container absolute inset-0 flex items-center justify-center px-8",
              !writing && "invisible"
            )}
          >
            <textarea
              aria-label={placeholder}
              className="max-h-full w-full resize-none overflow-y-auto bg-transparent text-center font-medium text-[clamp(24px,8.6cqw,44px)] text-zinc-900 leading-[1.16] tracking-[-0.03em] caret-rose-500 outline-none [scrollbar-width:none] placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              onChange={(e) => {
                setText(e.target.value);
                setFailed(false);
              }}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              ref={field}
              rows={1}
              value={text}
            />
          </div>
          {writing && shapes.length > 1 ? (
            <button
              aria-label={`Picture shape, ${nearest.label}. Arrow keys change it`}
              className="group absolute right-0 bottom-0 flex size-11 cursor-nwse-resize touch-none items-end justify-end p-3 outline-none"
              onKeyDown={onCornerKey}
              onLostPointerCapture={onRelease}
              onPointerDown={onDown}
              onPointerMove={onMove}
              type="button"
            >
              <span className="size-4 rounded-br-[9px] border-zinc-400 border-r-2 border-b-2 transition-colors duration-150 group-hover:border-zinc-600 group-focus-visible:border-rose-500 dark:border-zinc-500 dark:group-hover:border-zinc-300" />
            </button>
          ) : null}
        </div>

        <div className="flex h-14 items-center gap-1 pr-1 pl-3">
          {phase === "done" ? (
            <>
              <p className="mr-auto min-w-0 truncate text-[14px] text-zinc-600 dark:text-zinc-300">
                {prompt}
              </p>
              <button
                aria-label="Edit the prompt"
                className={ICON_BUTTON}
                onClick={edit}
                type="button"
              >
                <PenLine className="size-4" />
              </button>
              <button
                aria-label="Make another"
                className={ICON_BUTTON}
                onClick={generate}
                ref={redo}
                type="button"
              >
                <RotateCw className="size-4" />
              </button>
              <button
                aria-label="Download"
                className={ICON_BUTTON}
                onClick={() => save(picture, "picture.jpg")}
                type="button"
              >
                <Download className="size-4" />
              </button>
            </>
          ) : (
            <>
              <span
                aria-hidden="true"
                className="h-3.5 shrink-0 rounded-[4px] border-[1.5px] border-zinc-400 transition-[width] duration-200 dark:border-zinc-500"
                style={{ width: 14 * nearest.value }}
              />
              <span className="ml-1.5 text-[14px] text-zinc-500 tabular-nums dark:text-zinc-400">
                {nearest.label}
              </span>
              {failed ? (
                <span className="ml-2 min-w-0 truncate text-[14px] text-red-700 dark:text-red-400">
                  That didn’t work. Try again.
                </span>
              ) : null}
              <button
                className={cn(
                  "ml-auto flex h-10 shrink-0 items-center rounded-full bg-zinc-900 px-4 font-medium text-[14px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] transition-colors duration-150 hover:bg-zinc-800 active:bg-zinc-700 disabled:bg-zinc-100 disabled:text-zinc-400 disabled:shadow-none dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/[0.07] dark:disabled:text-zinc-500 dark:active:bg-zinc-300 dark:hover:bg-zinc-200",
                  FOCUS
                )}
                disabled={!prompt}
                onClick={writing ? generate : edit}
                ref={main}
                type="button"
              >
                {writing ? "Generate" : "Stop"}
              </button>
            </>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {phase === "making" ? "Making the picture" : null}
        {phase === "done" ? "The picture is ready" : null}
        {failed ? "The picture could not be made" : null}
      </p>
      {others.length ? (
        <div
          className={cn(
            "mt-3 flex flex-wrap justify-center gap-1.5 transition-opacity duration-200",
            phase === "making" && "opacity-0"
          )}
          inert={phase === "making"}
        >
          {others.map((s) => (
            <button
              className={cn(
                "min-h-9 rounded-full px-3 text-[13px] text-zinc-500 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                FOCUS
              )}
              key={s}
              onClick={() => {
                setText(s);
                setFailed(false);
                setPhase("writing");
              }}
              type="button"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
