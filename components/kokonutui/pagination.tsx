"use client";

/**
 * @author: @dorianbaffier
 * @description: Pagination
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PaginationProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  /** How many pages there are. */
  count?: number;
  /** The current page, from 1. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (page: number) => void;
}

const REEL = { type: "spring", stiffness: 420, damping: 42 } as const;
/** A jump longer than this starts part way, so the reel never blurs past. */
const LONGEST_ROLL = 12;
const HOLD_DELAY = 400;
const HOLD_EVERY = 90;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";

/** Steps once on click, then keeps stepping while it is held. */
function StepButton({
  label,
  icon: Icon,
  disabled,
  onStep,
}: {
  label: string;
  icon: typeof ChevronLeft;
  disabled: boolean;
  onStep: () => void;
}) {
  const step = useRef(onStep);
  step.current = onStep;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      aria-disabled={disabled || undefined}
      aria-label={label}
      className={cn(
        "relative flex size-10 shrink-0 touch-manipulation items-center justify-center rounded-full transition-colors duration-150",
        FOCUS,
        disabled
          ? "cursor-default text-zinc-300 dark:text-zinc-700"
          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 active:bg-zinc-200 dark:text-zinc-400 dark:active:bg-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
      )}
      onClick={() => {
        if (!(held.current || disabled)) {
          onStep();
        }
        held.current = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerCancel={stop}
      onPointerDown={(e) => {
        held.current = false;
        if (e.button !== 0) {
          return;
        }
        stop();
        const repeat = () => {
          held.current = true;
          step.current();
          timer.current = setTimeout(repeat, HOLD_EVERY);
        };
        timer.current = setTimeout(repeat, HOLD_DELAY);
      }}
      onPointerLeave={stop}
      onPointerUp={stop}
      type="button"
    >
      <Icon aria-hidden className="size-[18px]" strokeWidth={2} />
    </button>
  );
}

/**
 * Pagination that never changes width. The page numbers roll on a reel under
 * a plate that stays put, so Next is always in the same place, and the plate
 * takes a page number when you click it.
 */
export default function Pagination({
  count = 48,
  value,
  defaultValue = 6,
  onValueChange,
  className,
  ref,
  ...props
}: PaginationProps) {
  const [inner, setInner] = useState(defaultValue);
  const page = clamp(value ?? inner, 1, count);
  const [typing, setTyping] = useState(false);
  const reduced = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => navRef.current as HTMLElement, []);
  const plateRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  // Seven numbers where there is room, five on a phone.
  const [room, setRoom] = useState(7);
  const visible = Math.min(room, count);
  const half = Math.floor(visible / 2);
  const slot = Math.max(40, String(count).length * 9 + 16);

  /** The first page in the window. The plate leaves the middle at the ends. */
  const start = clamp(page - half, 1, Math.max(count - visible + 1, 1));
  const reelX = useMotionValue(-(start - 1) * slot);
  const plateX = useMotionValue((page - 1) * slot);
  const fadeStart = useMotionValue(start > 1 ? 1 : 0);
  const fadeEnd = useMotionValue(start + visible - 1 < count ? 1 : 0);
  const insideX = useTransform(plateX, (v) => -v);
  const width = visible * slot;

  // The number next to a pinned end fades, in place of a "…".
  const s0 = useTransform(fadeStart, (f) => f * slot);
  const s1 = useTransform(fadeStart, (f) => f * slot * 1.9);
  const e0 = useTransform(fadeEnd, (f) => f * slot);
  const e1 = useTransform(fadeEnd, (f) => f * slot * 1.9);
  const mask = useMotionTemplate`linear-gradient(to right, transparent ${s0}px, black ${s1}px, black calc(100% - ${e1}px), transparent calc(100% - ${e0}px))`;

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }
    const measure = () =>
      setRoom(nav.offsetWidth >= slot * 7 + 88 || count < 7 ? 7 : 5);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [slot, count]);

  const before = useRef({ start, page, visible });
  useEffect(() => {
    const was = before.current;
    before.current = { start, page, visible };
    const to = { reel: -(start - 1) * slot, plate: (page - 1) * slot };
    const jump = page - was.page;
    if (Math.abs(jump) > LONGEST_ROLL) {
      const skip = (jump - Math.sign(jump) * LONGEST_ROLL) * slot;
      reelX.jump(clamp(reelX.get() - skip, -(count - visible) * slot, 0));
      plateX.jump(plateX.get() + skip);
    }
    const spring = reduced || was.visible !== visible ? { duration: 0 } : REEL;
    const all = [
      animate(reelX, to.reel, spring),
      animate(plateX, to.plate, spring),
      animate(fadeStart, start > 1 ? 1 : 0, spring),
      animate(fadeEnd, start + visible - 1 < count ? 1 : 0, spring),
    ];
    return () => {
      for (const a of all) {
        a.stop();
      }
    };
  }, [
    start,
    page,
    visible,
    slot,
    count,
    reduced,
    reelX,
    plateX,
    fadeStart,
    fadeEnd,
  ]);

  useEffect(() => {
    if (!typing && refocus.current) {
      refocus.current = false;
      plateRef.current?.focus();
    }
  }, [typing]);

  const go = (to: number) => {
    const next = clamp(to, 1, count);
    if (next !== page) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to = {
      ArrowLeft: page - 1,
      ArrowRight: page + 1,
      Home: 1,
      End: count,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      go(to);
    }
  };

  const commit = (text: string) => {
    const n = Number.parseInt(text, 10);
    refocus.current = true;
    setTyping(false);
    if (!Number.isNaN(n)) {
      go(n);
    }
  };

  // Enough of the reel to cover the longest roll either way.
  const from = Math.max(1, start - LONGEST_ROLL - 1);
  const to = Math.min(count, start + visible + LONGEST_ROLL);
  const pages = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const end = start + visible - 1;
  const number =
    "absolute inset-y-0 flex items-center justify-center text-[14px] tabular-nums";

  const pin = (n: number, shown: boolean, side: string) => (
    <button
      aria-label={`Page ${n}`}
      className={cn(
        "absolute inset-y-0 z-10 flex touch-manipulation items-center justify-center rounded-full text-[14px] text-zinc-600 tabular-nums transition-[color,opacity] duration-200 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50",
        FOCUS,
        side,
        shown ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      onClick={() => go(n)}
      style={{ width: slot }}
      tabIndex={shown ? undefined : -1}
      type="button"
    >
      {n}
    </button>
  );

  return (
    <nav
      aria-label="Pagination"
      {...props}
      className={cn("flex w-full justify-center", className)}
      ref={navRef}
    >
      <div className="flex items-center gap-1">
        <StepButton
          disabled={page === 1}
          icon={ChevronLeft}
          label="Previous page"
          onStep={() => go(page - 1)}
        />
        <div className="relative h-10" style={{ width }}>
          {pin(1, start > 1, "left-0")}
          {pin(count, end < count, "right-0")}
          <motion.div
            className="absolute inset-0 overflow-hidden"
            style={{ maskImage: mask, WebkitMaskImage: mask }}
          >
            <motion.div className="absolute inset-0" style={{ x: reelX }}>
              {pages.map((n) => {
                const reachable =
                  n >= start + (start > 1 ? 1 : 0) &&
                  n <= end - (end < count ? 1 : 0);
                return (
                  <button
                    aria-hidden={reachable ? undefined : true}
                    aria-label={`Page ${n}`}
                    className={cn(
                      number,
                      "touch-manipulation rounded-full text-zinc-600 transition-colors duration-150 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50",
                      FOCUS,
                      "focus-visible:ring-inset"
                    )}
                    key={n}
                    onClick={() => go(n)}
                    style={{ width: slot, left: (n - 1) * slot }}
                    tabIndex={reachable && n !== page ? undefined : -1}
                    type="button"
                  >
                    {n}
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
          {/* The plate rides the same reel, and prints its own white numbers. */}
          <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-full">
            <motion.div className="absolute inset-0" style={{ x: reelX }}>
              <motion.div
                className="absolute inset-y-0.5 left-0.5 overflow-hidden rounded-full bg-zinc-900 dark:bg-zinc-100"
                style={{ width: slot - 4, x: plateX }}
              >
                <motion.div
                  aria-hidden
                  className={cn(
                    "absolute -inset-y-0.5 -left-0.5 font-medium text-white dark:text-zinc-900",
                    typing && "opacity-0"
                  )}
                  style={{ x: insideX }}
                >
                  {pages.map((n) => (
                    <span
                      className={number}
                      key={n}
                      style={{ width: slot, left: (n - 1) * slot }}
                    >
                      {n}
                    </span>
                  ))}
                </motion.div>
                {typing ? (
                  <input
                    aria-label={`Go to page, 1 to ${count}`}
                    autoFocus
                    className="pointer-events-auto absolute inset-0 w-full bg-transparent text-center font-medium text-[16px] text-white tabular-nums caret-orange-400 outline-none sm:text-[14px] dark:text-zinc-900 dark:caret-orange-600"
                    defaultValue=""
                    enterKeyHint="go"
                    inputMode="numeric"
                    maxLength={String(count).length}
                    onBlur={() => setTyping(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        // Or the same press would open the field again.
                        e.preventDefault();
                        commit(e.currentTarget.value);
                      } else if (e.key === "Escape") {
                        refocus.current = true;
                        setTyping(false);
                      }
                    }}
                    placeholder={String(page)}
                  />
                ) : (
                  <button
                    aria-current="page"
                    aria-label={`Page ${page} of ${count}, press to type a page`}
                    className="pointer-events-auto absolute inset-0 cursor-text rounded-full outline-none ring-inset focus-visible:ring-2 focus-visible:ring-orange-400 dark:focus-visible:ring-orange-600"
                    onClick={() => setTyping(true)}
                    onKeyDown={onKeyDown}
                    ref={plateRef}
                    title="Type a page"
                    type="button"
                  />
                )}
              </motion.div>
            </motion.div>
          </div>
        </div>
        <StepButton
          disabled={page === count}
          icon={ChevronRight}
          label="Next page"
          onStep={() => go(page + 1)}
        />
      </div>
    </nav>
  );
}
