"use client";

/**
 * @author: @dorianbaffier
 * @description: Review Summary
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";
/** A star with rounded points, on a 24 grid. */
const STAR =
  "M12 2.6c.5 0 1 .3 1.2.8l2.2 4.5c.1.2.3.4.6.4l4.9.7c1.1.2 1.5 1.5.7 2.3l-3.5 3.5c-.2.2-.3.5-.2.7l.8 4.9c.2 1.1-1 2-1.9 1.4l-4.4-2.3a.8.8 0 0 0-.8 0l-4.4 2.3c-1 .5-2.1-.3-1.9-1.4l.8-4.9c0-.2 0-.5-.2-.7l-3.5-3.5c-.8-.8-.4-2.1.7-2.3l4.9-.7c.3 0 .5-.2.6-.4l2.2-4.5c.2-.5.7-.8 1.2-.8Z";
const STARS = [1, 2, 3, 4, 5];
/** How long your star is in the air before its bar moves, in seconds. */
const FLIGHT = 0.45;
const ROLL = {
  in: (direction: number) => ({ y: `${direction * 70}%`, opacity: 0 }),
  shown: { y: "0%", opacity: 1 },
  out: (direction: number) => ({ y: `${direction * -70}%`, opacity: 0 }),
};

export interface ReviewSummaryProps
  extends Omit<ComponentProps<"section">, "children" | "defaultValue"> {
  /** Reviews with 1, 2, 3, 4 and 5 stars, without this visitor's. */
  votes?: [number, number, number, number, number];
  /** This visitor's stars, controlled. null for none. */
  value?: number | null;
  defaultValue?: number | null;
  /** BCP 47 locale for numbers, such as "fr-FR". */
  locale?: string;
  onValueChange?: (stars: number | null) => void;
  className?: string;
}

interface Flight {
  key: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/** Text whose changed characters roll: up when the value grows, down when not. */
function Rolling({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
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
      {chars.map((char, i) => {
        // Keyed from the right, so cents stay over cents.
        const column = chars.length - i;
        return (
          <span
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            key={column}
          >
            <AnimatePresence
              custom={direction}
              initial={false}
              mode="popLayout"
            >
              <motion.span
                animate="shown"
                className="inline-block whitespace-pre"
                custom={direction}
                exit="out"
                initial="in"
                key={char}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                variants={ROLL}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/** A line of text that changes in place. */
function Swap({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
          exit={{ opacity: 0, y: -5 }}
          initial={{ opacity: 0, y: 5 }}
          key={id}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The average, one bar per star count, and where your own vote landed. */
function Bars({
  votes,
  mine,
  count,
  wait,
  endRef,
}: {
  votes: number[];
  mine: number | null;
  count: (value: number) => string;
  wait: number;
  endRef: (star: number, el: HTMLSpanElement | null) => void;
}) {
  // A little past the longest, so even that bar has room to grow.
  const most = Math.max(1, ...votes) * 1.15;
  const width = `${count(Math.max(...votes)).length + 0.5}ch`;
  return (
    <ul className="mt-5 space-y-1.5">
      {STARS.toReversed().map((star) => {
        const n = votes[star - 1];
        const isMine = mine === star;
        return (
          <li className="flex h-6 items-center gap-3 text-[13px]" key={star}>
            <span className="w-2 font-medium tabular-nums">
              {star}
              <span className="sr-only">{star === 1 ? " star" : " stars"}</span>
            </span>
            <span className="relative h-2.5 flex-1 rounded-full bg-zinc-100 dark:bg-white/10">
              <motion.span
                animate={{ width: `${n ? Math.max(4, (n / most) * 100) : 0}%` }}
                className="absolute inset-y-0 left-0 flex justify-end rounded-full bg-zinc-900 dark:bg-white"
                initial={false}
                ref={(el) => endRef(star, el)}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 26,
                  delay: isMine ? wait : 0,
                }}
              >
                <AnimatePresence initial={false}>
                  {isMine && (
                    <motion.span
                      animate={{ opacity: 1 }}
                      className="mr-0.5 size-1.5 self-center rounded-full bg-orange-500"
                      exit={{ opacity: 0 }}
                      initial={{ opacity: 0 }}
                      transition={{ duration: 0.15, delay: wait }}
                    />
                  )}
                </AnimatePresence>
              </motion.span>
            </span>
            <span
              className="flex justify-end text-zinc-500 dark:text-zinc-400"
              style={{ minWidth: width }}
            >
              <Rolling format={count} value={n} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The rating and the way to add yours, in one card. Your star flies to its
 * row, the bar takes it in, and the average moves by exactly your vote.
 */
export default function ReviewSummary({
  votes = [2, 1, 4, 11, 24],
  value,
  defaultValue = null,
  locale = "en-US",
  onValueChange,
  className,
  ...props
}: ReviewSummaryProps) {
  const [own, setOwn] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const reduceMotion = useReducedMotion();
  const card = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const ends = useRef<(HTMLSpanElement | null)[]>([]);
  const flights = useRef(0);

  const mine = value === undefined ? own : value;
  const all = votes.map((n, i) => n + (mine === i + 1 ? 1 : 0));
  const total = all.reduce((sum, n) => sum + n, 0);
  const average = total
    ? all.reduce((sum, n, i) => sum + n * (i + 1), 0) / total
    : 0;
  const lit = hover ?? mine ?? 0;
  const whole = new Intl.NumberFormat(locale);
  const decimal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const launch = (star: number) => {
    const box = card.current?.getBoundingClientRect();
    const from = buttons.current[star - 1]?.getBoundingClientRect();
    const to = ends.current[star - 1]?.getBoundingClientRect();
    if (reduceMotion || !(box && from && to)) {
      return;
    }
    flights.current += 1;
    // Half the star's 24px, so it leaves and lands by its center.
    setFlight({
      key: flights.current,
      from: {
        x: from.left + from.width / 2 - box.left - 12,
        y: from.top + from.height / 2 - box.top - 12,
      },
      to: {
        x: to.right - box.left - 12,
        y: to.top + to.height / 2 - box.top - 12,
      },
    });
  };

  const vote = (star: number) => {
    // Your own star again takes the vote back.
    const next = star === mine ? null : star;
    if (next) {
      launch(next);
    } else {
      setHover(null);
    }
    setOwn(next);
    onValueChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent, star: number) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      event.key
    ];
    if (step) {
      event.preventDefault();
      buttons.current[Math.min(4, Math.max(0, star - 1 + step))]?.focus();
    }
  };

  let prompt: ReactNode = "Your rating";
  if (mine) {
    prompt = `You gave it ${mine}`;
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Reviews"
        {...props}
        className={cn(
          "w-full max-w-[380px] rounded-[28px] bg-white p-5 text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
          className
        )}
      >
        <div className="relative" ref={card}>
          <div className="flex items-end gap-3">
            <Rolling
              className="font-semibold text-[52px] leading-none tracking-[-0.04em]"
              format={decimal.format}
              value={average}
            />
            <p className="pb-1 text-[14px] text-zinc-500 leading-snug dark:text-zinc-400">
              out of 5
              <br />
              <Rolling
                format={(n) =>
                  `${whole.format(n)} ${n === 1 ? "review" : "reviews"}`
                }
                value={total}
              />
            </p>
          </div>

          <Bars
            count={whole.format}
            endRef={(star, el) => {
              ends.current[star - 1] = el;
            }}
            mine={mine}
            votes={all}
            wait={flight ? FLIGHT - 0.03 : 0}
          />

          <div className="mt-5 flex h-14 items-center justify-between rounded-[18px] bg-zinc-100 pr-2 pl-4 dark:bg-white/[0.06]">
            <span className="font-medium text-[14px]">
              <Swap id={String(mine)}>{prompt}</Swap>
            </span>
            <div
              aria-label="Your rating"
              className="flex"
              onPointerLeave={() => setHover(null)}
              role="radiogroup"
            >
              {STARS.map((star) => (
                // biome-ignore lint/a11y/useSemanticElements: star buttons acting as a radio group, with arrow keys handled here
                <button
                  aria-checked={mine === star}
                  aria-label={star === 1 ? "1 star" : `${star} stars`}
                  className={cn(
                    "flex h-11 w-9 items-center justify-center rounded-xl max-[359px]:w-7",
                    FOCUS
                  )}
                  key={star}
                  onClick={() => vote(star)}
                  onKeyDown={(event) => onKeyDown(event, star)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      setHover(star);
                    }
                  }}
                  ref={(el) => {
                    buttons.current[star - 1] = el;
                  }}
                  role="radio"
                  tabIndex={star === (mine ?? 1) ? 0 : -1}
                  type="button"
                >
                  <svg
                    aria-hidden="true"
                    className={cn(
                      "size-6 transition-colors duration-150",
                      star <= lit
                        ? "fill-orange-500"
                        : "fill-zinc-300 dark:fill-white/20"
                    )}
                    viewBox="0 0 24 24"
                  >
                    <path d={STAR} />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {flight && (
            <motion.svg
              animate={{ ...flight.to, scale: 0.3, rotate: -140 }}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 size-6 fill-orange-500"
              initial={{ ...flight.from, scale: 1, rotate: 0 }}
              key={flight.key}
              onAnimationComplete={() => setFlight(null)}
              transition={{
                duration: FLIGHT,
                ease: EASE_OUT,
                x: { duration: FLIGHT, ease: [0.4, 0, 0.6, 1] },
                scale: { duration: FLIGHT, ease: [0.6, 0, 1, 0.6] },
              }}
              viewBox="0 0 24 24"
            >
              <path d={STAR} />
            </motion.svg>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
