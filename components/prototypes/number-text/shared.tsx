"use client";

import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const mod = (n: number, m: number) => ((n % m) + m) % m;
export const clamp = (n: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, n));

const FACES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Face({ n, pos }: { n: number; pos: MotionValue<number> }) {
  const y = useTransform(pos, (p) => {
    const o = mod(n - p, 10);
    return `${(o > 5 ? o - 10 : o) * 1.45}em`;
  });
  return (
    <motion.span
      className="absolute inset-[0.2em_0.08em] text-center"
      style={{ y }}
    >
      {n}
    </motion.span>
  );
}

function Digit({
  digit,
  up,
  delay,
}: {
  digit: number;
  up: boolean;
  delay: number;
}) {
  const pos = useMotionValue(digit);
  const target = useRef(digit);
  const reduced = useReducedMotion();

  useEffect(() => {
    let step = digit - mod(target.current, 10);
    if (step === 0) {
      return;
    }
    if (up && step < 0) {
      step += 10;
    } else if (!up && step > 0) {
      step -= 10;
    }
    target.current += step;
    if (reduced) {
      pos.set(target.current);
      return;
    }
    const run = animate(pos, target.current, {
      type: "spring",
      visualDuration: 0.5,
      bounce: 0.12,
      delay,
    });
    return () => run.stop();
  }, [digit, up, delay, pos, reduced]);

  return (
    <span
      className="relative -mx-[0.08em] -my-[0.2em] inline-block px-[0.08em] py-[0.2em] tabular-nums"
      style={{
        // Clipping with a mask keeps the text baseline; overflow would not.
        maskImage:
          "linear-gradient(to bottom, transparent, #000 0.24em, #000 calc(100% - 0.24em), transparent)",
      }}
    >
      <span className="invisible">0</span>
      {FACES.map((n) => (
        <Face key={n} n={n} pos={pos} />
      ))}
    </span>
  );
}

/** Text whose digits roll. Columns are matched from the right. */
export function Roll({
  text,
  up = true,
  className,
  tint,
}: {
  text: string;
  up?: boolean;
  className?: string;
  /** Class put on the characters that changed, for a moment. */
  tint?: string;
}) {
  const chars = [...text];
  const [last, setLast] = useState(text);
  const [hot, setHot] = useState(0);

  if (last !== text) {
    // How many characters, counted from the right, sit after the first change.
    let i = 0;
    const a = last.padStart(text.length);
    while (i < text.length && a.at(i - text.length) === text[i]) {
      i++;
    }
    setHot(text.length - i);
    setLast(text);
  }
  useEffect(() => {
    if (hot === 0 || !text) {
      return;
    }
    const timer = setTimeout(() => setHot(0), 650);
    return () => clearTimeout(timer);
  }, [hot, text]);

  return (
    <span className={cn("inline-flex", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, i) => {
          const right = chars.length - i;
          const isDigit = char >= "0" && char <= "9";
          return (
            <span
              className={cn(
                "inline-block whitespace-pre transition-colors",
                right <= hot && tint ? cn("duration-100", tint) : "duration-700"
              )}
              key={`${right}-${isDigit ? "d" : char}`}
            >
              {isDigit ? (
                <Digit delay={(right - 1) * 0.018} digit={+char} up={up} />
              ) : (
                char
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export function Pill({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-100 px-4 font-medium text-[13px] text-zinc-800 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-200/80 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40 dark:bg-zinc-800 dark:text-zinc-100 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700",
        className
      )}
      type="button"
      {...props}
    />
  );
}

export const SOLID =
  "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200";

/** Runs `frame` while the element is on screen and the tab is visible. */
export function useFrame(
  ref: React.RefObject<Element | null>,
  frame: (dt: number, now: number) => void
) {
  const fn = useRef(frame);
  useEffect(() => {
    fn.current = frame;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let raf = 0;
    let last = 0;
    let onScreen = false;
    const loop = (now: number) => {
      fn.current(last ? Math.min(0.05, (now - last) / 1000) : 0, now);
      last = now;
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (onScreen && !document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [ref]);
}

export function prefersReduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
