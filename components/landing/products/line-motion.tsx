"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SOFT } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

/** The site's strong ease-out, for the glide and the caption swap. */
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { duration: 0.28, ease: EASE_OUT };
const SWAP = { duration: 0.2, ease: EASE_OUT };

/** Both sets end on the same values, so the first render matches the server. */
const SHOWN = { opacity: 1, y: 0, filter: "blur(0px)" };
const SWAP_FULL = {
  initial: { opacity: 0, y: 4, filter: "blur(2px)" },
  exit: { opacity: 0, y: -4, filter: "blur(2px)" },
};
const SWAP_REDUCED = {
  initial: { opacity: 0, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: 0, filter: "blur(0px)" },
};

/**
 * The soft tile under the pointed name. Render it inside every entry of one
 * line with the same `group`; only the pointed entry shows it, and since it is
 * one shared layout element it glides from name to name instead of blinking.
 */
export function LineTile({
  group,
  active,
  className,
}: {
  group: string;
  active: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (!active) {
    return null;
  }
  return (
    <motion.span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 bg-black/[0.05] dark:bg-white/[0.08]",
        className
      )}
      layoutId={`${group}-tile`}
      transition={reduced ? { duration: 0 } : GLIDE}
    />
  );
}

/**
 * The caption under a line, swapped in place: the old one lifts away under a
 * short blur as the new one rises in. Every possible line is laid out unseen
 * in the same cell, so the caption keeps the size of its longest line and the
 * page never moves.
 */
export function LineCaption({
  text,
  lines,
  align = "center",
  className,
}: {
  text: string;
  /** Every line it can show, to size the cell. */
  lines: string[];
  align?: "center" | "start";
  className?: string;
}) {
  const reduced = useReducedMotion();
  const swap = reduced ? SWAP_REDUCED : SWAP_FULL;
  return (
    <div
      className={cn(
        "relative grid text-[12.5px]",
        align === "start" ? "text-left" : "text-center",
        SOFT,
        className
      )}
    >
      {[...new Set(lines)].map((line) => (
        <span
          aria-hidden
          className="invisible col-start-1 row-start-1"
          key={line}
        >
          {line}
        </span>
      ))}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.p
          animate={SHOWN}
          className="col-start-1 row-start-1"
          exit={swap.exit}
          initial={swap.initial}
          key={text}
          transition={SWAP}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
