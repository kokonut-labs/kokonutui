"use client";

import { RotateCw, Share } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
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

const SHOT =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=2000&h=700&fit=crop&fm=jpg&q=80";
const FRAMES = 9;
const LENGTH = 24;
const EXPORT_MS = 7500;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const clock = (s: number) =>
  `0:${String(Math.min(Math.floor(s), LENGTH)).padStart(2, "0")}`;
/** The shot pans slowly right, so a frame is a position in the photo. */
const pan = (t: number) => `${8 + t * 74}% 50%`;

export function ProgressFilmDemo() {
  const [value, setValue] = useState(0);
  const [head, setHead] = useState(1);
  const strip = useRef<HTMLDivElement>(null);
  const done = value >= 1;

  useEffect(() => {
    if (done) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      const pace = 0.5 + Math.abs(Math.sin(now / 900));
      setValue((v) => Math.min(v + (dt / EXPORT_MS) * pace, 1));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [done]);

  const at = done ? head : value;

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
      setHead((h) => Math.min(Math.max(h + step / LENGTH, 0), 1));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section className="w-full max-w-[460px] rounded-[26px] bg-white p-2.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-200 dark:bg-zinc-800">
          <div
            aria-label={`Frame at ${clock(at * LENGTH)}`}
            className="absolute inset-0"
            role="img"
            style={{
              backgroundImage: `url("${SHOT}")`,
              backgroundPosition: pan(at),
              backgroundSize: "auto 128%",
            }}
          />
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-1 font-medium text-[12px] text-white tabular-nums backdrop-blur-sm">
            {clock(at * LENGTH)} / {clock(LENGTH)}
          </span>
        </div>

        {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: becomes a slider once the export is done. */}
        <div
          aria-label={done ? "Preview position" : "Exporting first-boat.mp4"}
          aria-valuemax={done ? LENGTH : 100}
          aria-valuemin={0}
          aria-valuenow={Math.round(done ? head * LENGTH : value * 100)}
          className={cn(
            "relative mt-2.5 h-14 touch-pan-y select-none rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
            done && "cursor-ew-resize"
          )}
          onKeyDown={keys}
          onPointerDown={scrub}
          onPointerMove={scrub}
          ref={strip}
          role={done ? "slider" : "progressbar"}
          tabIndex={done ? 0 : -1}
        >
          <Frames className="opacity-45 grayscale dark:opacity-35" />
          <div
            className="absolute inset-0"
            style={{ clipPath: `inset(0 ${(1 - value) * 100}% 0 0)` }}
          >
            <Frames />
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
              first-boat.mp4
            </p>
            <p
              aria-live="polite"
              className="truncate text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400"
            >
              {done
                ? "Drag the strip to check it"
                : `Frame ${Math.round(value * LENGTH * 60).toLocaleString("en-US")} of 1,440`}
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
                      setValue(0);
                    }}
                    type="button"
                  >
                    <RotateCw aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    className="flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 pr-3.5 pl-3 font-medium text-[13.5px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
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

function Frames({ className }: { className?: string }) {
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
          style={{
            backgroundImage: `url("${SHOT}")`,
            backgroundPosition: pan(i / (FRAMES - 1)),
            backgroundSize: "auto 128%",
          }}
        />
      ))}
    </div>
  );
}
