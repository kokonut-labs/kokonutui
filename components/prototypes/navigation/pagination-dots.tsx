"use client";

import { Pause, Play } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PaginationDotsProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  count?: number;
  /** The current slide, from 0. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (index: number) => void;
  /** Seconds a slide stays before the next one. 0 turns autoplay off. */
  duration?: number;
  /** Holds the timer from outside, while the slide is hovered for example. */
  paused?: boolean;
}

const DOT = 6;
const LONG = 28;
/** Center to center, for the dots around the long one. */
const PITCH = 14;
const MOVE = { type: "spring", stiffness: 420, damping: 36 } as const;
/** Dots shown before the row starts to scroll. */
const WINDOW = 7;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

/**
 * Dots for a carousel. The current one is also the timer: it stretches, then
 * fills until the next slide. Long rows scroll and taper at the ends.
 */
export default function PaginationDots({
  count = 9,
  value,
  defaultValue = 0,
  onValueChange,
  duration = 5,
  paused = false,
  className,
  ...props
}: PaginationDotsProps) {
  const [inner, setInner] = useState(defaultValue);
  const index = clamp(value ?? inner, 0, count - 1);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduced = useReducedMotion();
  const spring = reduced ? { duration: 0 } : MOVE;
  const fill = useMotionValue(0);
  const fillX = useTransform(fill, (f) => `${(f - 1) * 100}%`);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);

  const go = (to: number) => {
    const next = (to + count) % count;
    setInner(next);
    if (next !== index) {
      onValueChange?.(next);
    }
  };
  const goRef = useRef(go);
  goRef.current = go;

  // Autoplay starts stopped for people who ask for less motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStopped(true);
    }
    const sync = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const timed = duration > 0;
  const running = timed && !(stopped || held || paused || hidden);
  const seen = useRef(index);
  useEffect(() => {
    if (seen.current !== index) {
      seen.current = index;
      fill.set(0);
    }
    if (!running) {
      return;
    }
    // Picks up from what was left, not from the start.
    const controls = animate(fill, 1, {
      duration: duration * (1 - fill.get()),
      ease: "linear",
      onComplete: () => goRef.current(index + 1),
    });
    return () => controls.stop();
  }, [index, running, duration, fill]);

  const shownCount = Math.min(count, WINDOW);
  const start = clamp(
    index - Math.floor(shownCount / 2),
    0,
    Math.max(count - shownCount, 0)
  );
  const width = (shownCount - 1) * PITCH + LONG;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: count - 1,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      const next = (to + count) % count;
      go(next);
      dots.current[next]?.focus({ preventScroll: true });
    }
  };

  /** How big a dot is drawn: full in the middle, tapered where more follow. */
  const size = (i: number) => {
    const fromStart = i - start;
    const fromEnd = start + shownCount - 1 - i;
    if (fromStart < 0 || fromEnd < 0) {
      return 0;
    }
    const more =
      (fromStart < fromEnd && start > 0) ||
      (fromEnd < fromStart && start + shownCount < count);
    const edge = Math.min(fromStart, fromEnd);
    return more && edge < 2 ? 0.45 + edge * 0.25 : 1;
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: pauses its own timer while pointed at
    <div
      aria-label="Slides"
      role="group"
      {...props}
      className={cn(
        "inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.05)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
        timed && "pr-1.5",
        className
      )}
      onBlur={() => setHeld(false)}
      onFocus={(e) => setHeld(e.target.matches(":focus-visible"))}
      onKeyDown={onKeyDown}
    >
      <div className="relative h-10 overflow-hidden" style={{ width }}>
        {Array.from({ length: count }, (_, i) => {
          const current = i === index;
          const x = (i - start) * PITCH + (i > index ? LONG - DOT : 0);
          const s = size(i);
          return (
            <motion.button
              animate={{ x, width: current ? LONG : DOT, opacity: s ? 1 : 0 }}
              aria-current={current ? "true" : undefined}
              aria-label={`Slide ${i + 1} of ${count}`}
              className="group absolute inset-y-0 left-0 touch-manipulation outline-none after:absolute after:-inset-x-1 after:inset-y-0"
              initial={false}
              key={`dot-${i.toString()}`}
              onClick={() => go(i)}
              ref={(el) => {
                dots.current[i] = el;
              }}
              tabIndex={current ? 0 : -1}
              transition={spring}
              type="button"
            >
              <motion.span
                animate={{ scale: s || 0.4 }}
                className="absolute inset-x-0 top-1/2 -mt-[3px] block h-1.5 overflow-hidden rounded-full bg-zinc-300 transition-colors duration-150 group-hover:bg-zinc-400 group-focus-visible:ring-2 group-focus-visible:ring-zinc-500 group-focus-visible:ring-offset-2 dark:bg-zinc-600 dark:group-focus-visible:ring-offset-zinc-900 dark:group-hover:bg-zinc-500"
                initial={false}
                transition={spring}
              >
                {current ? (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-50"
                    style={timed ? { x: fillX } : undefined}
                  />
                ) : null}
              </motion.span>
            </motion.button>
          );
        })}
      </div>
      {timed ? (
        <button
          aria-label={stopped ? "Play slides" : "Pause slides"}
          className="relative ml-1 flex size-7 touch-manipulation items-center justify-center rounded-full text-zinc-600 outline-none transition-colors duration-150 after:absolute after:-inset-2 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:focus-visible:ring-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          onClick={() => {
            setStopped((s) => !s);
            setHeld(false);
          }}
          type="button"
        >
          {stopped ? (
            <Play aria-hidden className="ml-px size-3 fill-current" />
          ) : (
            <Pause aria-hidden className="size-3 fill-current" />
          )}
        </button>
      ) : null}
    </div>
  );
}
