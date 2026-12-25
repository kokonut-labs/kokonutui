"use client";

/**
 * @author: @kokonutui
 * @description: Download Progress
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Pause, Play } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Speed: the bar is made of thin ticks, and each tick stands as tall as the
 * download was fast when it filled. You see how far it is and how it is
 * going in one look, and you can point at any moment to read its speed.
 */

export interface DownloadProgressProps
  extends Omit<ComponentProps<"section">, "children"> {
  fileName?: string;
  /** Size of the file in MB. */
  size?: number;
  /**
   * Speed in MB per second at each of the 64 equal parts received so far:
   * push one every time another 64th of the file is in. Leave it out to play
   * the demo.
   */
  speeds?: number[];
  /** The speed that fills the full height, in MB per second. */
  topSpeed?: number;
  onPausedChange?: (paused: boolean) => void;
  onRestart?: () => void;
}

const TICKS = 64;
const TOP_SPEED = 96;
const DOT = 0.09;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Demo network: steady, then a bad patch, then fast. MB per second. */
function networkSpeed(tick: number) {
  const wobble =
    Math.sin(tick * 0.55) * 9 +
    Math.sin(tick * 1.7 + 1) * 6 +
    Math.sin(tick * 3.1) * 3;
  let base = 58;
  if (tick < 7) {
    base = 18 + tick * 6;
  } else if (tick > 25 && tick < 34) {
    base = 58 - Math.sin(((tick - 25) / 9) * Math.PI) * 50;
  } else if (tick >= 34) {
    base = 74;
  }
  return Math.min(
    Math.max(base + wobble * (base < 30 ? 0.25 : 1), 5),
    TOP_SPEED
  );
}

const amount = (mb: number) =>
  mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${Math.round(mb)} MB`;

const seconds = (s: number) => {
  const whole = Math.max(1, Math.ceil(s));
  return whole >= 60
    ? `${Math.floor(whole / 60)} min ${whole % 60} s`
    : `${whole} s`;
};

export default function DownloadProgress({
  fileName = "Blender 5.2.dmg",
  size = 1240,
  speeds: given,
  topSpeed = TOP_SPEED,
  onPausedChange,
  onRestart,
  className,
  ...props
}: DownloadProgressProps) {
  const [played, setPlayed] = useState<number[]>([]);
  const demo = given === undefined;
  const speeds = given ?? played;
  const part = size / TICKS;
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const filled = speeds.length;
  const done = filled >= TICKS;

  useEffect(() => {
    if (!demo || paused || done) {
      return;
    }
    const speed = networkSpeed(filled);
    // Six times real time, so the demo finishes.
    const wait = Math.min((part / speed) * 170 + 45, 480);
    const id = window.setTimeout(
      () => setPlayed((all) => [...all, speed]),
      wait
    );
    return () => window.clearTimeout(id);
  }, [demo, part, filled, paused, done]);

  const recent = speeds.slice(-5);
  const now = recent.length
    ? recent.reduce((a, b) => a + b, 0) / recent.length
    : 0;
  const average = filled ? speeds.reduce((a, b) => a + b, 0) / filled : 0;
  const got = filled * part;
  const slow = !(done || paused) && filled > 8 && now < 28;

  let status = filled
    ? `${Math.round(now)} MB/s, ${seconds((size - got) / Math.max(now, 1))} left`
    : "Connecting";
  if (done) {
    status = `Average ${Math.round(average)} MB/s`;
  } else if (paused) {
    status = "Paused";
  } else if (slow) {
    status = `Slow connection, ${Math.round(now)} MB/s`;
  }

  const point = (e: PointerEvent) => {
    const r = bar.current?.getBoundingClientRect();
    if (!r) {
      return;
    }
    const i = Math.floor(((e.clientX - r.left) / r.width) * TICKS);
    setHover(i >= 0 && i < filled ? i : null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        {...props}
        className={cn(
          "w-full max-w-[460px] rounded-[26px] bg-white p-5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-semibold text-[16px] leading-6 tracking-[-0.01em]">
              {fileName}
            </p>
            <p className="mt-0.5 text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400">
              {done ? amount(size) : `${amount(got)} of ${amount(size)}`}
            </p>
          </div>
          <p className="shrink-0 font-semibold text-[32px] tabular-nums leading-10 tracking-[-0.04em]">
            {Math.round((filled / TICKS) * 100)}
            <span className="ml-0.5 font-medium text-[18px] text-zinc-400 tracking-normal dark:text-zinc-500">
              %
            </span>
          </p>
        </div>

        <div
          aria-label={`Downloading ${fileName}`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.round((filled / TICKS) * 100)}
          aria-valuetext={status}
          className="relative mt-3 flex h-[72px] touch-pan-y items-end"
          onPointerLeave={() => setHover(null)}
          onPointerMove={point}
          ref={bar}
          role="progressbar"
        >
          {Array.from({ length: TICKS }, (_, i) => {
            const on = i < filled;
            const level = on
              ? Math.min(Math.max(speeds[i] / topSpeed, 0.12), 1)
              : DOT;
            return (
              <span
                className="flex h-full flex-1 items-end justify-center"
                // biome-ignore lint/suspicious/noArrayIndexKey: ticks never reorder.
                key={i}
              >
                <motion.span
                  animate={{ scaleY: level }}
                  className={cn(
                    "h-full w-[3px] origin-bottom rounded-full transition-colors duration-300 max-sm:w-[2.5px]",
                    !on && "bg-zinc-300 dark:bg-zinc-700",
                    on && !done && "bg-[#1673FF] dark:bg-[#4A93FF]",
                    on && done && "bg-emerald-500",
                    on && paused && "bg-zinc-400 dark:bg-zinc-500",
                    hover !== null && hover !== i && on && "opacity-35"
                  )}
                  initial={false}
                  transition={{ type: "spring", duration: 0.5, bounce: 0.35 }}
                />
              </span>
            );
          })}
          {hover !== null && (
            <span
              className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-900 px-2.5 py-1 font-medium text-[12px] text-white tabular-nums dark:bg-white dark:text-zinc-900"
              style={{
                left: `clamp(32px, ${((hover + 0.5) / TICKS) * 100}%, calc(100% - 32px))`,
              }}
            >
              {Math.round(speeds[hover])} MB/s
            </span>
          )}
        </div>

        <div className="mt-4 flex h-9 items-center justify-between gap-3">
          <p
            className={cn(
              "flex min-w-0 items-center gap-1.5 truncate text-[13.5px] tabular-nums transition-colors duration-200",
              slow
                ? "text-rose-600 dark:text-rose-400"
                : "text-zinc-600 dark:text-zinc-300"
            )}
          >
            {done && (
              <motion.span
                animate={{ scale: 1, opacity: 1 }}
                className="flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white"
                initial={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                <Check aria-hidden="true" className="size-3" strokeWidth={3} />
              </motion.span>
            )}
            {status}
          </p>
          {done ? (
            <button
              className="h-9 shrink-0 rounded-full bg-zinc-900 px-4 font-medium text-[13.5px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
              onClick={() => {
                setPlayed([]);
                onRestart?.();
              }}
              type="button"
            >
              Download again
            </button>
          ) : (
            <button
              className="flex h-9 w-[98px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-zinc-100 font-medium text-[13.5px] outline-hidden transition-colors duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              onClick={() => {
                setPaused(!paused);
                onPausedChange?.(!paused);
              }}
              type="button"
            >
              {paused ? (
                <Play aria-hidden="true" className="size-3.5 fill-current" />
              ) : (
                <Pause aria-hidden="true" className="size-3.5 fill-current" />
              )}
              {paused ? "Resume" : "Pause"}
            </button>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
