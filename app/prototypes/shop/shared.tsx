"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";
export const INK =
  "bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-600 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 dark:active:bg-zinc-300";
export const CARD =
  "bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10";
export const MUTED = "text-zinc-500 dark:text-zinc-400";

const FOCUS_POINTS: Record<string, [x: number, y: number, zoom: number]> = {
  "1514228742587-6b1558fcca3d": [0.3, 0.68, 1.9],
  "1507473885765-e6ed057f782c": [0.42, 0.4, 1.4],
  "1503602642458-232111445657": [0.5, 0.58, 1.15],
  "1612196808214-b8e1d6145a8c": [0.53, 0.62, 1.9],
  "1610701596007-11502861dcfa": [0.42, 0.62, 1.3],
  "1602143407151-7111542de6e8": [0.5, 0.5, 1.2],
  "1591047139829-d91aecb6caea": [0.48, 0.55, 1.25],
};

/** Unsplash photo at a set size. The shareable build swaps in local copies. */
export const photo = (id: string, w: number, h: number) => {
  const focus = FOCUS_POINTS[id];
  // Small thumbnails crop in on the thing itself.
  const crop =
    focus && w <= 240
      ? `&crop=focalpoint&fp-x=${focus[0]}&fp-y=${focus[1]}&fp-z=${focus[2]}`
      : "";
  const url = `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop${crop}&fm=jpg&q=75`;
  const local = (globalThis as { __PHOTOS?: Record<string, string> }).__PHOTOS;
  return local?.[url] ?? url;
};

export const PHOTOS = {
  shell: "1505843490538-5133c6c7d0e1",
  chair: "1598300042247-d088f8ab3a91",
  jacket: "1591047139829-d91aecb6caea",
  mug: "1514228742587-6b1558fcca3d",
  lamp: "1507473885765-e6ed057f782c",
  stool: "1503602642458-232111445657",
  vase: "1612196808214-b8e1d6145a8c",
  cups: "1610701596007-11502861dcfa",
  bottle: "1602143407151-7111542de6e8",
};

export const usd = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);

/** Only the characters that changed roll: up when it grows, down when not. */
export function Rolling({
  value,
  format = usd,
  className,
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const [last, setLast] = useState(value);
  const [direction, setDirection] = useState(1);
  if (last !== value) {
    setDirection(value > last ? 1 : -1);
    setLast(value);
  }
  const text = format(value);
  const chars = [...text];
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((char, i) => (
        <span
          aria-hidden="true"
          className="relative inline-block overflow-hidden"
          key={chars.length - i}
        >
          <AnimatePresence custom={direction} initial={false} mode="popLayout">
            <motion.span
              animate="shown"
              className="inline-block whitespace-pre"
              custom={direction}
              exit="out"
              initial="in"
              key={char}
              transition={{ duration: 0.26, ease: EASE_OUT }}
              variants={{
                in: (d: number) => ({ y: `${d * 70}%`, opacity: 0 }),
                shown: { y: "0%", opacity: 1 },
                out: (d: number) => ({ y: `${d * -70}%`, opacity: 0 }),
              }}
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/** Text that swaps in place without changing the line's height. */
export function Swap({
  id,
  children,
  className,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
          exit={{ opacity: 0, y: -5, filter: "blur(2px)" }}
          initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
          key={id}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A small − n + control. − at one removes. */
export function Stepper({
  value,
  name,
  onChange,
}: {
  value: number;
  name: string;
  onChange: (value: number) => void;
}) {
  const button = cn(
    "relative flex size-7 items-center justify-center rounded-full text-zinc-500 transition-colors after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white",
    FOCUS
  );
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-white/5">
      <button
        aria-label={value === 1 ? `Remove ${name}` : `One less ${name}`}
        className={button}
        onClick={() => onChange(value - 1)}
        type="button"
      >
        <svg aria-hidden="true" className="size-3" viewBox="0 0 12 12">
          <path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <Rolling
        className="min-w-4 justify-center font-medium text-[13px]"
        format={String}
        value={value}
      />
      <button
        aria-label={`One more ${name}`}
        className={button}
        onClick={() => onChange(value + 1)}
        type="button"
      >
        <svg aria-hidden="true" className="size-3" viewBox="0 0 12 12">
          <path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </span>
  );
}

export function Tick({
  className,
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      fill="none"
      viewBox="0 0 16 16"
    >
      <motion.path
        animate={{ pathLength: 1 }}
        d="M3.5 8.5l3 3 6-7"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        transition={{ duration: 0.25, ease: EASE_OUT, delay }}
      />
    </svg>
  );
}
