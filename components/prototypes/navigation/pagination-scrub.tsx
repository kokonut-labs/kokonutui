"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PaginationScrubProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  count?: number;
  /** The current page, from 1. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (page: number) => void;
  /** What is on a page, shown before you go there. */
  getLabel?: (page: number) => string;
}

const NAMES =
  "Abara Adler Ahn Akins Alvarez Amari Baek Baptiste Bauer Bello Berg Brandt Cardoso Castillo Chen Choi Costa Cruz Dalal Dang Diallo Dubois Duarte Eklund Endo Farah Ferrari Fischer Fofana Garcia Gomez Greene Gupta Haddad Hahn Hassan Hayashi Holm Ibarra Ito Jansen Jensen Jung Kang Kaur Keita Kim Kovac Kwon Lang Larsen Lee Lindqvist Lopez Mansour Mbeki Mehta Moreau Mori Nakata Navarro Nguyen Novak Oduya Okafor Olsen Ortega Park Patel Pereira Petrov Quinn Rahman Reyes Rossi Ruiz Saito Santos Schmidt Seo Silva Singh Sato Tanaka Tran Torres Ueda Vance Varga Vega Wagner Weber Wong Yamada Yilmaz Yoon Zafar Zhang"
    .split(" ")
    .sort();

/** The demo's pages: a directory of people, split into even spreads. */
function peopleOn(page: number, count: number) {
  const at = (i: number) =>
    NAMES[Math.min(Math.floor((i / count) * NAMES.length), NAMES.length - 1)];
  const first = at(page - 1);
  const next = at(page - 0.4);
  return first === next ? first : `${first} – ${next}`;
}

/** How far a tick feels the pointer, in px. */
const REACH = 44;
const FOLLOW = { stiffness: 700, damping: 50 } as const;
const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const STEP =
  "flex size-10 shrink-0 touch-manipulation items-center justify-center rounded-full outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";
const STEP_ON =
  "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 active:bg-zinc-200 dark:text-zinc-400 dark:active:bg-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50";
const STEP_OFF = "cursor-default text-zinc-300 dark:text-zinc-700";

/** One page's tick. It grows as the pointer comes near. */
function Tick({
  at,
  pointer,
  near,
  state,
}: {
  /** Center of the tick, from 0 to 1. */
  at: number;
  /** The pointer in px, and the track's width. */
  pointer: MotionValue<{ x: number; width: number }>;
  /** 1 while the pointer is on the track. */
  near: MotionValue<number>;
  state: "current" | "seen" | "ahead";
}) {
  const scaleY = useTransform(() => {
    const { x, width } = pointer.get();
    const d = clamp(1 - Math.abs(x - at * width) / REACH, 0, 1);
    const swell = d * d * (3 - 2 * d) * near.get();
    return 0.4 + 0.45 * swell;
  });
  return (
    <span className="flex h-full flex-1 items-center justify-center">
      <motion.span
        className={cn(
          "h-full w-[2px] rounded-full transition-colors duration-150",
          state === "current" && "bg-transparent",
          state === "seen" && "bg-zinc-500 dark:bg-zinc-400",
          state === "ahead" && "bg-zinc-300 dark:bg-zinc-600"
        )}
        style={{ scaleY }}
      />
    </span>
  );
}

/**
 * Pagination for long lists. Every page is a tick; run along them to see
 * what each page holds, and let go on the one you want.
 */
export default function PaginationScrub({
  count = 48,
  value,
  defaultValue = 17,
  onValueChange,
  getLabel,
  className,
  ...props
}: PaginationScrubProps) {
  const [inner, setInner] = useState(defaultValue);
  const page = clamp(value ?? inner, 1, count);
  const [peek, setPeek] = useState<number | null>(null);
  const shown = peek ?? page;
  const label = getLabel ? getLabel(shown) : peopleOn(shown, count);
  const reduced = useReducedMotion();

  const trackRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ track: 320, bubble: 120 });
  const dragging = useRef(false);

  const pointer = useMotionValue({ x: 0, width: 320 });
  const near = useSpring(0, FOLLOW);
  const at = (p: number) => ((p - 0.5) / count) * size.track;
  const needle = useMotionValue(at(page));
  const bubble = useMotionValue(0);

  // More pages than there is room for: a tick stands for a few of them.
  const ticks = Math.min(count, Math.max(12, Math.floor(size.track / 6)));

  useLayoutEffect(() => {
    const track = trackRef.current;
    const b = bubbleRef.current;
    if (!(track && b)) {
      return;
    }
    const measure = () =>
      setSize({ track: track.offsetWidth, bubble: b.offsetWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(b);
    return () => observer.disconnect();
  }, []);

  const needleTo = at(page);
  const bubbleTo = clamp(
    at(shown) - size.bubble / 2,
    -8,
    size.track - size.bubble + 8
  );
  const drawn = useRef(size.track);
  useEffect(() => {
    // Dragging sticks to the finger; a click or a key glides.
    const still = reduced || dragging.current || drawn.current !== size.track;
    drawn.current = size.track;
    const spring = still
      ? { duration: 0 }
      : ({ type: "spring", stiffness: 500, damping: 42 } as const);
    const a = animate(needle, needleTo, spring);
    const b = animate(bubble, bubbleTo, spring);
    return () => {
      a.stop();
      b.stop();
    };
  }, [needleTo, bubbleTo, size.track, reduced, needle, bubble]);

  const go = (to: number) => {
    const next = clamp(to, 1, count);
    if (next !== page) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const pageAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    pointer.set({ x, width: box.width });
    return clamp(Math.floor((x / box.width) * count) + 1, 1, count);
  };

  const release = (commit: boolean) => {
    if (dragging.current && commit && peek !== null) {
      go(peek);
    }
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = {
      ArrowLeft: page - 1,
      ArrowDown: page - 1,
      ArrowRight: page + 1,
      ArrowUp: page + 1,
      PageUp: page + 10,
      PageDown: page - 10,
      Home: 1,
      End: count,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      setPeek(null);
      go(to);
    }
  };

  return (
    <nav
      aria-label="Pagination"
      {...props}
      className={cn("w-full max-w-lg select-none", className)}
    >
      <div className="flex items-end gap-2">
        <button
          aria-disabled={page === 1 || undefined}
          aria-label="Previous page"
          className={cn(STEP, page === 1 ? STEP_OFF : STEP_ON)}
          onClick={() => go(page - 1)}
          type="button"
        >
          <ChevronLeft aria-hidden className="size-[18px]" strokeWidth={2} />
        </button>
        <div className="min-w-0 flex-1">
          <motion.div
            aria-hidden
            className={cn(
              "mb-1 flex h-8 w-max items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13px] transition-colors duration-150",
              peek === null || peek === page
                ? "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            )}
            ref={bubbleRef}
            style={{ x: bubble }}
          >
            <span className="font-medium tabular-nums">{shown}</span>
            <span className="opacity-80">{label}</span>
          </motion.div>
          <div
            aria-label="Page"
            aria-valuemax={count}
            aria-valuemin={1}
            aria-valuenow={page}
            aria-valuetext={`Page ${page} of ${count}, ${getLabel ? getLabel(page) : peopleOn(page, count)}`}
            className="relative flex h-10 cursor-pointer touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500"
            onKeyDown={onKeyDown}
            onPointerCancel={() => {
              release(false);
              setPeek(null);
              near.set(0);
            }}
            onPointerDown={(e) => {
              if (e.button === 0) {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragging.current = true;
                near.set(1);
                setPeek(pageAt(e));
              }
            }}
            onPointerLeave={() => {
              if (!dragging.current) {
                setPeek(null);
                near.set(0);
              }
            }}
            onPointerMove={(e) => {
              if (dragging.current || e.pointerType === "mouse") {
                near.set(1);
                setPeek(pageAt(e));
              }
            }}
            onPointerUp={(e) => {
              release(true);
              if (e.pointerType !== "mouse") {
                setPeek(null);
                near.set(0);
              }
            }}
            ref={trackRef}
            role="slider"
            tabIndex={0}
          >
            {Array.from({ length: ticks }, (_, i) => {
              const first = Math.floor((i / ticks) * count) + 1;
              const next = Math.floor(((i + 1) / ticks) * count) + 1;
              let state: "current" | "seen" | "ahead" = "ahead";
              if (page >= first && page < next) {
                state = "current";
              } else if (first < page) {
                state = "seen";
              }
              return (
                <Tick
                  at={(i + 0.5) / ticks}
                  key={first}
                  near={near}
                  pointer={pointer}
                  state={state}
                />
              );
            })}
            <motion.span
              aria-hidden
              className="pointer-events-none absolute top-1 bottom-1 left-0 -ml-[2px] w-1 rounded-full bg-orange-600 dark:bg-orange-500"
              style={{ x: needle }}
            />
          </div>
        </div>
        <button
          aria-disabled={page === count || undefined}
          aria-label="Next page"
          className={cn(STEP, page === count ? STEP_OFF : STEP_ON)}
          onClick={() => go(page + 1)}
          type="button"
        >
          <ChevronRight aria-hidden className="size-[18px]" strokeWidth={2} />
        </button>
      </div>
    </nav>
  );
}
