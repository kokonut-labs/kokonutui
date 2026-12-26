"use client";

/**
 * @author: @dorianbaffier
 * @description: Scratch Card
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check } from "lucide-react";
import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";
/** Share of the foil that has to go before the rest lets go. */
const ENOUGH = 0.45;
/** Width of a scratch, in px. */
const BRUSH = 38;
/** Passes the card makes when it scratches itself. */
const PASSES = 5;

const FOIL_STOPS = [
  [0, "#b9bcc4"],
  [0.22, "#e3e5ea"],
  [0.42, "#aeb1ba"],
  [0.6, "#d9dbe1"],
  [0.8, "#a7aab4"],
  [1, "#cfd2d9"],
] as const;

export interface ScratchCardProps
  extends Omit<ComponentProps<"section">, "children" | "title"> {
  /** What's under the foil, in big letters. */
  prize?: string;
  /** The code that comes with it. */
  code?: string;
  title?: string;
  description?: string;
  /** Title and description once the foil is off. */
  wonTitle?: string;
  wonDescription?: string;
  /** Printed all over the foil. */
  pattern?: string;
  /** Color of the card under the foil, any CSS color. Text on it is white. */
  color?: string;
  onReveal?: () => void;
  onApply?: (code: string) => void;
  className?: string;
}

interface Point {
  x: number;
  y: number;
}

/** Brushed foil with a small print, drawn to fill the canvas. */
function drawFoil(canvas: HTMLCanvasElement, pattern: string) {
  const { offsetWidth: width, offsetHeight: height } = canvas;
  const ctx = canvas.getContext("2d");
  if (!(ctx && width && height)) {
    return;
  }
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  for (const [at, tone] of FOIL_STOPS) {
    sheen.addColorStop(at, tone);
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);
  // Fine grain along the brushing.
  for (let y = 0; y < height; y += 1) {
    const noise = Math.sin(y * 12.9898) * 43_758.5453;
    ctx.fillStyle = `rgba(255,255,255,${(noise - Math.floor(noise)) * 0.08})`;
    ctx.fillRect(0, y, width, 1);
  }
  ctx.fillStyle = "rgba(60,64,76,0.16)";
  ctx.font = "600 15px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  const gap = Math.max(34, ctx.measureText(pattern).width + 20);
  for (let row = 0; row * 26 < height + 26; row += 1) {
    for (let col = 0; col * gap < width + gap; col += 1) {
      ctx.fillText(pattern, col * gap + (row % 2 ? gap / 2 : 0), row * 26 + 14);
    }
  }
}

function rub(canvas: HTMLCanvasElement, from: Point, to: Point) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.lineCap = "round";
  ctx.lineWidth = BRUSH;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  // A tap has no length, and a line without one draws nothing.
  ctx.lineTo(to.x + 0.01, to.y);
  ctx.stroke();
}

/** Share of the foil already gone, from a sample of its pixels. */
function cleared(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!(ctx && canvas.width && canvas.height)) {
    return 0;
  }
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let gone = 0;
  let seen = 0;
  for (let i = 3; i < data.length; i += 4 * 97) {
    seen += 1;
    if (data[i] < 40) {
      gone += 1;
    }
  }
  return gone / seen;
}

/** Where a hand would be, `t` of the way through a zigzag over the card. */
function zigzag(t: number, width: number, height: number): Point {
  const along = t * PASSES;
  const pass = Math.floor(along);
  const across = along - pass;
  return {
    x: width * (0.06 + 0.88 * (pass % 2 ? 1 - across : across)),
    y: height * (0.12 + 0.76 * t),
  };
}

/**
 * Scratch the foil to find a discount, and use its code in one press. The
 * last scraps let go on their own, and the card can scratch itself for anyone
 * who can't.
 */
export default function ScratchCard({
  prize = "25% off",
  code = "LUCKY25",
  title = "Scratch for your discount",
  description = "Every card wins something.",
  wonTitle = `You got ${prize}`,
  wonDescription = "Good on this order until midnight.",
  pattern = "%",
  color = "#0f5c4a",
  onReveal,
  onApply,
  className,
  ...props
}: ScratchCardProps) {
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState(false);
  const reduceMotion = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<Point | null>(null);
  const strokes = useRef(0);
  const auto = useRef<AnimationPlaybackControls>(undefined);

  useEffect(() => {
    const el = canvas.current;
    if (!el) {
      return;
    }
    // Redraws on resize, unless someone has started.
    const observer = new ResizeObserver(() => {
      if (strokes.current === 0) {
        drawFoil(el, pattern);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pattern]);

  useEffect(() => () => auto.current?.stop(), []);

  const reveal = () => {
    if (open) {
      return;
    }
    auto.current?.stop();
    last.current = null;
    setOpen(true);
    onReveal?.();
  };

  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) {
      return;
    }
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    // The page may show the card scaled, so go back to its own pixels.
    const ratio = el.offsetWidth / box.width;
    const to = {
      x: (event.clientX - box.left) * ratio,
      y: (event.clientY - box.top) * ratio,
    };
    rub(el, last.current, to);
    last.current = to;
    strokes.current += 1;
    if (strokes.current % 6 === 0 && cleared(el) > ENOUGH) {
      reveal();
    }
  };

  const scratchItself = () => {
    const el = canvas.current;
    if (!el || reduceMotion) {
      reveal();
      return;
    }
    if (auto.current) {
      return;
    }
    strokes.current += 1;
    const { offsetWidth: width, offsetHeight: height } = el;
    let from = zigzag(0, width, height);
    auto.current = animate(0, 1, {
      duration: 0.9,
      ease: "linear",
      onUpdate: (t) => {
        const to = zigzag(Math.min(t, 0.999), width, height);
        rub(el, from, to);
        from = to;
      },
      onComplete: reveal,
    });
  };

  const press = () => {
    if (!open) {
      scratchItself();
    } else if (!applied) {
      setApplied(true);
      onApply?.(code);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label={title}
        {...props}
        className={cn(
          "w-full max-w-[360px] rounded-[28px] bg-white p-3 text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
          className
        )}
      >
        <div
          className="relative h-[168px] select-none overflow-hidden rounded-[18px] text-white"
          style={{ backgroundColor: color }}
        >
          <div
            aria-hidden={!open}
            className="flex size-full flex-col items-center justify-center px-4 text-center"
          >
            <p className="font-semibold text-[56px] leading-none tracking-[-0.04em] max-[359px]:text-[46px]">
              {prize}
            </p>
            <p className="mt-3 select-text font-medium font-mono text-[17px] text-white/75 tracking-[0.14em]">
              {code}
            </p>
          </div>
          <AnimatePresence>
            {!open && (
              <motion.div
                aria-hidden="true"
                className="absolute inset-0"
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              >
                <canvas
                  className="size-full cursor-grab touch-none active:cursor-grabbing"
                  onPointerCancel={() => {
                    last.current = null;
                  }}
                  onPointerDown={(event) => {
                    const el = event.currentTarget;
                    el.setPointerCapture(event.pointerId);
                    const box = el.getBoundingClientRect();
                    const ratio = el.offsetWidth / box.width;
                    last.current = {
                      x: (event.clientX - box.left) * ratio,
                      y: (event.clientY - box.top) * ratio,
                    };
                    scratch(event);
                  }}
                  onPointerMove={scratch}
                  onPointerUp={(event) => {
                    last.current = null;
                    if (cleared(event.currentTarget) > ENOUGH) {
                      reveal();
                    }
                  }}
                  ref={canvas}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="px-2 pt-4 pb-2">
          <div aria-live="polite">
            <h3 className="font-semibold text-[17px] tracking-tight">
              {open ? wonTitle : title}
            </h3>
            <p className="mt-0.5 text-[14px] text-zinc-500 dark:text-zinc-400">
              {open ? wonDescription : description}
            </p>
          </div>
          <button
            className={cn(
              "mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-[14px] font-medium text-[15px] transition-colors",
              open && !applied
                ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                : "bg-zinc-100 hover:bg-zinc-200 dark:bg-white/10 dark:hover:bg-white/15",
              FOCUS,
              "focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900"
            )}
            onClick={press}
            type="button"
          >
            {applied && <Check aria-hidden="true" className="size-4" />}
            {applied && "Applied to your order"}
            {!applied && (open ? `Use ${code}` : "Scratch it for me")}
          </button>
        </div>
      </section>
    </MotionConfig>
  );
}
