"use client";

/**
 * @author: @dorianbaffier
 * @description: Plan Calculator
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface CalculatorPlan {
  id: string;
  name: string;
  /** Monthly price with the included seats. */
  base: number;
  /** Seats the base price covers. */
  included: number;
  /** Price of each seat after those. Leave it out for a plan that stops there. */
  perSeat?: number;
}

export interface PlanCalculatorProps
  extends Omit<ComponentProps<"section">, "children" | "onSelect" | "title"> {
  title?: string;
  /** From the smallest to the largest. */
  plans?: CalculatorPlan[];
  seats?: number;
  defaultSeats?: number;
  maxSeats?: number;
  onSeatsChange?: (seats: number) => void;
  onSelect?: (choice: {
    plan: CalculatorPlan;
    seats: number;
    price: number;
  }) => void;
  currency?: string;
  locale?: string;
}

const DEMO_PLANS: CalculatorPlan[] = [
  { id: "starter", name: "Starter", base: 0, included: 3 },
  { id: "team", name: "Team", base: 0, included: 0, perSeat: 12 },
  { id: "business", name: "Business", base: 228, included: 25, perSeat: 8 },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOLLOW = { type: "spring", duration: 0.35, bounce: 0.15 } as const;
const CHART = 132;
const LOWEST = 8;

const cost = (plan: CalculatorPlan, seats: number) => {
  const extra = Math.max(0, seats - plan.included);
  return extra > 0 && plan.perSeat === undefined
    ? Number.POSITIVE_INFINITY
    : plan.base + extra * (plan.perSeat ?? 0);
};

/** The cheapest plan that fits. On a tie, the larger one: it has more in it. */
const bestFor = (plans: CalculatorPlan[], seats: number) =>
  plans.reduce((best, plan) =>
    cost(plan, seats) <= cost(best, seats) ? plan : best
  );

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100";

/**
 * What a team would pay, drawn as one bar per seat. Slide along it and the
 * cheapest plan for that size takes over by itself, so nobody has to work out
 * where the next plan starts to pay off.
 */
export default function PlanCalculator({
  title = "How big is your team?",
  plans = DEMO_PLANS,
  seats: controlled,
  defaultSeats = 12,
  maxSeats = 40,
  onSeatsChange,
  onSelect,
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: PlanCalculatorProps) {
  const [inner, setInner] = useState(defaultSeats);
  const seats = Math.min(Math.max(controlled ?? inner, 1), maxSeats);
  const chart = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  const id = useId();

  const bars = Array.from({ length: maxSeats }, (_, i) => {
    const plan = bestFor(plans, i + 1);
    return { seats: i + 1, plan, price: cost(plan, i + 1) };
  });
  const { plan, price } = bars[seats - 1];
  const top = Math.max(...bars.map((bar) => bar.price), 1);
  const height = (value: number) =>
    LOWEST + (value / top) * (CHART - LOWEST - 40);

  const money = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);

  const change = (next: number) => {
    const to = Math.min(Math.max(Math.round(next), 1), maxSeats);
    if (to !== seats) {
      setInner(to);
      onSeatsChange?.(to);
    }
  };

  const slide = (event: PointerEvent) => {
    const box = chart.current?.getBoundingClientRect();
    if (box) {
      change(((event.clientX - box.left) / box.width) * maxSeats + 0.5);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowRight: seats + 1,
      ArrowUp: seats + 1,
      ArrowLeft: seats - 1,
      ArrowDown: seats - 1,
      PageUp: seats + 5,
      PageDown: seats - 5,
      Home: 1,
      End: maxSeats,
    };
    if (event.key in steps) {
      event.preventDefault();
      change(steps[event.key]);
    }
  };

  // The one thing worth knowing at this size.
  const free = bars.filter(
    (bar) => bar.seats > seats && bar.price === price
  ).length;
  const next = bars.find((bar) => bar.seats > seats && bar.plan !== plan);
  let tip = `${money(price / seats)} a seat`;
  if (price === 0) {
    tip = `Free for up to ${seats + free} people`;
  } else if (free > 0) {
    tip = `Room for ${free} more at the same price`;
  } else if (next && next.seats - seats <= 4) {
    tip = `${next.plan.name} is the better deal from ${next.seats} seats`;
  }

  const zone = (of: CalculatorPlan) => {
    const own = bars.filter((bar) => bar.plan === of);
    const from = own.at(0)?.seats;
    const to = own.at(-1)?.seats;
    if (from === undefined || to === undefined) {
      return null;
    }
    if (to === maxSeats) {
      return { from, text: `${from} or more` };
    }
    return { from, text: from === 1 ? `Up to ${to}` : `${from} to ${to}` };
  };

  const count = `${seats} ${seats === 1 ? "seat" : "seats"}`;
  const at = `${((seats - 0.5) / maxSeats) * 100}%`;

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby={`${id}-title`}
        {...props}
        className={cn(
          "w-full max-w-[400px] rounded-[28px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <div className="px-4 pt-4">
          <h3
            className="text-[14px] text-zinc-500 leading-5 dark:text-zinc-400"
            id={`${id}-title`}
          >
            {title}
          </h3>
          <p className="mt-2 flex items-baseline gap-2">
            <Rolling text={money(price)} />
            <span className="text-[15px] text-zinc-500 dark:text-zinc-400">
              a month
            </span>
          </p>
          <div className="relative mt-1 h-5 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-0 truncate text-[14px] text-emerald-700 tabular-nums leading-5 dark:text-emerald-400"
                exit={{ opacity: 0, y: -10 }}
                initial={{ opacity: 0, y: 10 }}
                // Only a new sentence moves; a new number just changes.
                key={tip.replace(/[\d.,]+/g, "")}
                transition={{ duration: 0.22, ease: EASE_OUT }}
              >
                {tip}
              </motion.p>
            </AnimatePresence>
          </div>

          <div
            aria-label="Seats"
            aria-valuemax={maxSeats}
            aria-valuemin={1}
            aria-valuenow={seats}
            aria-valuetext={`${count}, ${plan.name}, ${money(price)} a month`}
            className={cn(
              "relative mt-3 cursor-grab touch-pan-y select-none rounded-xl active:cursor-grabbing",
              FOCUS
            )}
            onKeyDown={onKeyDown}
            onLostPointerCapture={() => setHeld(false)}
            onPointerDown={(event) => {
              if (event.button === 0) {
                event.currentTarget.setPointerCapture(event.pointerId);
                setHeld(true);
                // A finger may only be starting to scroll the page, so it
                // waits for a move or a tap.
                if (event.pointerType === "mouse") {
                  slide(event);
                }
              }
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                slide(event);
              }
            }}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                slide(event);
              }
            }}
            role="slider"
            style={{ height: CHART }}
            tabIndex={0}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-end"
              ref={chart}
            >
              {bars.map((bar) => {
                const inPlan = bar.plan === plan;
                const passed = bar.seats <= seats;
                return (
                  <span
                    className="flex h-full flex-1 items-end px-[1.5px]"
                    key={bar.seats}
                  >
                    <span
                      className={cn(
                        "w-full rounded-full transition-colors duration-200",
                        passed &&
                          inPlan &&
                          "bg-emerald-600 dark:bg-emerald-500",
                        passed &&
                          !inPlan &&
                          "bg-emerald-600/35 dark:bg-emerald-500/35",
                        !passed && inPlan && "bg-zinc-300 dark:bg-zinc-600",
                        !(passed || inPlan) && "bg-zinc-200/80 dark:bg-zinc-800"
                      )}
                      style={{ height: height(bar.price) }}
                    />
                  </span>
                );
              })}
            </div>

            {/* The label rides on top of the bars, and stays inside the card. */}
            <motion.div
              animate={{ left: at, y: -height(price) - 8 }}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0"
              initial={false}
              transition={FOLLOW}
            >
              <motion.span
                animate={{ x: `${-((seats - 0.5) / maxSeats) * 100}%` }}
                className={cn(
                  "flex h-7 items-center whitespace-nowrap rounded-full px-3 font-medium text-[13px] tabular-nums transition-colors duration-150",
                  held
                    ? "bg-emerald-700 text-white dark:bg-emerald-400 dark:text-zinc-950"
                    : "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                )}
                initial={false}
                transition={FOLLOW}
              >
                {count}
              </motion.span>
            </motion.div>
          </div>
        </div>

        <div className="mt-3 grid auto-cols-fr grid-flow-col gap-1 rounded-[20px] bg-zinc-100 p-1 dark:bg-white/[0.06]">
          {plans.map((option) => {
            const own = zone(option);
            const on = option === plan;
            return (
              <button
                aria-pressed={on}
                className={cn(
                  "relative h-[58px] min-w-0 select-none rounded-2xl px-3 text-left disabled:opacity-40",
                  FOCUS
                )}
                disabled={!own}
                key={option.id}
                onClick={() => own && !on && change(own.from)}
                type="button"
              >
                {on ? (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-2xl bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_3px_rgb(0_0_0/0.08)] dark:bg-zinc-700 dark:shadow-none"
                    initial={false}
                    layoutId={`${id}-plan`}
                    transition={FOLLOW}
                  />
                ) : null}
                <span className="relative block truncate font-medium text-[14.5px] leading-5">
                  {option.name}
                </span>
                <span
                  className={cn(
                    "relative block truncate text-[12.5px] tabular-nums leading-[18px] transition-colors duration-200",
                    on
                      ? "text-zinc-600 dark:text-zinc-300"
                      : "text-zinc-500 dark:text-zinc-400"
                  )}
                >
                  {own?.text ?? "Never cheapest"}
                </span>
              </button>
            );
          })}
        </div>

        <button
          className="mt-2 h-[52px] w-full select-none rounded-[20px] bg-zinc-900 font-medium text-[15px] text-white outline-none transition-colors duration-150 hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 active:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:active:bg-zinc-200 dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-white"
          onClick={() => onSelect?.({ plan, seats, price })}
          type="button"
        >
          {price === 0
            ? `Start free with ${plan.name}`
            : `Continue with ${plan.name}`}
        </button>
      </section>
    </MotionConfig>
  );
}

const DIGITS = "0123456789";

/** Digits roll to their new value; a longer number makes room for itself. */
function Rolling({ text }: { text: string }) {
  const chars = [...text];
  return (
    <span className="flex h-[52px] items-center font-semibold text-[48px] tabular-nums leading-none tracking-[-0.045em]">
      <span className="sr-only">{text}</span>
      <AnimatePresence initial={false}>
        {chars.map((char, i) => {
          const digit = DIGITS.indexOf(char);
          return (
            <motion.span
              animate={{ width: "auto", opacity: 1 }}
              aria-hidden="true"
              className="inline-block h-[52px] overflow-hidden leading-[52px]"
              exit={{ width: 0, opacity: 0 }}
              initial={{ width: 0, opacity: 0 }}
              // Counted from the right, so the units stay the units.
              key={`${digit < 0 ? char : "digit"}-${chars.length - i}`}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {digit < 0 ? (
                char
              ) : (
                <span
                  className="flex flex-col transition-transform duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                  style={{ translate: `0 -${digit * 52}px` }}
                >
                  {[...DIGITS].map((n) => (
                    <span className="h-[52px]" key={n}>
                      {n}
                    </span>
                  ))}
                </span>
              )}
            </motion.span>
          );
        })}
      </AnimatePresence>
    </span>
  );
}
