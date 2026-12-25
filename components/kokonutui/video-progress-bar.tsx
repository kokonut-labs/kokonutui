"use client";

/**
 * @author: @kokonutui
 * @description: Video Progress Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCw, Share } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Filmstrip: a video export shown as the video. Frames turn from grey to
 * color as they render, and when the last one lands the same strip is the
 * scrubber, so you can check the result without going anywhere.
 */

export interface VideoProgressBarProps
  extends Omit<ComponentProps<"section">, "children"> {
  /** One wide frame. The preview pans across it, and so does the strip. */
  src?: string;
  /** Real frames in order, evenly spaced. They replace the pan across `src`. */
  frames?: string[];
  fileName?: string;
  /** Length of the video in seconds. */
  duration?: number;
  /** Share exported, 0 to 1. Leave it out to play the demo. */
  value?: number;
  onShare?: () => void;
  onRestart?: () => void;
}

const SHOT =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=2000&h=700&fit=crop&fm=jpg&q=80";
const FRAMES = 9;
const FPS = 60;
const EXPORT_MS = 7500;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Background for a moment of the video, `at` from 0 to 1. */
function shot(src: string, frames: string[] | undefined, at: number) {
  if (frames?.length) {
    const i = Math.min(Math.floor(at * frames.length), frames.length - 1);
    return {
      backgroundImage: `url("${frames[i]}")`,
      backgroundPosition: "50% 50%",
      backgroundSize: "cover",
    };
  }
  return {
    backgroundImage: `url("${src}")`,
    backgroundPosition: `${8 + at * 74}% 50%`,
    backgroundSize: "auto 128%",
  };
}

export default function VideoProgressBar({
  src = SHOT,
  frames,
  fileName = "first-boat.mp4",
  duration = 24,
  value: given,
  onShare,
  onRestart,
  className,
  ...props
}: VideoProgressBarProps) {
  const [played, setPlayed] = useState(0);
  const demo = given === undefined;
  const value = demo ? played : Math.min(Math.max(given, 0), 1);
  const [head, setHead] = useState(1);
  const strip = useRef<HTMLDivElement>(null);
  const done = value >= 1;

  useEffect(() => {
    if (!demo || done) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      const pace = 0.5 + Math.abs(Math.sin(now / 900));
      setPlayed((v) => Math.min(v + (dt / EXPORT_MS) * pace, 1));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [demo, done]);

  const at = done ? head : value;
  const total = Math.round(duration * FPS);

  const scrub = (e: PointerEvent) => {
    const r = strip.current?.getBoundingClientRect();
    if (done && r) {
      setHead(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1));
    }
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (done && step) {
      e.preventDefault();
      setHead((h) => Math.min(Math.max(h + step / duration, 0), 1));
    }
  };

  // A progress bar until the export is done, then a slider.
  const role = done
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": "Preview position",
        "aria-valuemin": 0,
        "aria-valuemax": duration,
        "aria-valuenow": Math.round(head * duration),
        "aria-valuetext": clock(head * duration),
        onKeyDown: keys,
        onPointerDown: scrub,
        onPointerMove: scrub,
      }
    : {
        role: "progressbar",
        "aria-label": `Exporting ${fileName}`,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": Math.round(value * 100),
      };

  return (
    <MotionConfig reducedMotion="user">
      <section
        {...props}
        className={cn(
          "w-full max-w-[460px] rounded-[26px] bg-white p-2.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-200 dark:bg-zinc-800">
          <div
            aria-label={`Frame at ${clock(at * duration)}`}
            className="absolute inset-0"
            role="img"
            style={shot(src, frames, at)}
          />
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-1 font-medium text-[12px] text-white tabular-nums backdrop-blur-sm">
            {clock(at * duration)} / {clock(duration)}
          </span>
        </div>

        <div
          {...role}
          className={cn(
            "relative mt-2.5 h-14 touch-pan-y select-none rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
            done && "cursor-ew-resize"
          )}
          ref={strip}
        >
          <Frames
            className="opacity-45 grayscale dark:opacity-35"
            frames={frames}
            src={src}
          />
          <div
            className="absolute inset-0"
            style={{ clipPath: `inset(0 ${(1 - value) * 100}% 0 0)` }}
          >
            <Frames frames={frames} src={src} />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-zinc-900 shadow-[0_0_0_2px_#fff] dark:bg-white dark:shadow-[0_0_0_2px_var(--color-zinc-900)]"
            style={{ left: `${Math.min(Math.max(at * 100, 0.6), 99.4)}%` }}
          />
        </div>

        <div className="flex h-[60px] items-center justify-between gap-3 pt-2.5 pr-1 pl-2">
          <div className="min-w-0">
            <p className="truncate font-medium text-[14.5px] leading-5">
              {fileName}
            </p>
            <p
              aria-live="polite"
              className="truncate text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400"
            >
              {done
                ? "Drag the strip to check it"
                : `Frame ${Math.round(value * total).toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`}
            </p>
          </div>
          <div className="relative flex shrink-0 items-center justify-end">
            <AnimatePresence initial={false} mode="popLayout">
              {done ? (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-1"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0, y: 6 }}
                  key="done"
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                >
                  <button
                    aria-label="Export again"
                    className="flex size-9 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    onClick={() => {
                      setHead(1);
                      setPlayed(0);
                      onRestart?.();
                    }}
                    type="button"
                  >
                    <RotateCw aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    className="flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 pr-3.5 pl-3 font-medium text-[13.5px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
                    onClick={onShare}
                    type="button"
                  >
                    <Share aria-hidden="true" className="size-3.5" />
                    Share
                  </button>
                </motion.div>
              ) : (
                <motion.p
                  animate={{ opacity: 1 }}
                  className="font-semibold text-[24px] tabular-nums tracking-[-0.03em]"
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  initial={{ opacity: 0 }}
                  key="value"
                >
                  {Math.round(value * 100)}
                  <span className="ml-0.5 font-medium text-[15px] text-zinc-400 dark:text-zinc-500">
                    %
                  </span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function Frames({
  src,
  frames,
  className,
}: {
  src: string;
  frames?: string[];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex gap-px overflow-hidden rounded-xl",
        className
      )}
    >
      {Array.from({ length: FRAMES }, (_, i) => (
        <span
          className="h-full flex-1"
          // biome-ignore lint/suspicious/noArrayIndexKey: frames never reorder.
          key={i}
          style={shot(src, frames, i / (FRAMES - 1))}
        />
      ))}
    </div>
  );
}
