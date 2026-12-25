"use client";

import { motion, useReducedMotion } from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface StepperStep {
  id: string;
  title: string;
  /** What the person chose, shown under the title once the step is done. */
  summary?: string;
}

export interface StepperLineProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  steps?: StepperStep[];
  /** The current step, from 0. Equal to `steps.length` when all are done. */
  value?: number;
  defaultValue?: number;
  /** Called when a finished step is pressed. */
  onValueChange?: (index: number) => void;
  /** State of the current step. */
  status?: "idle" | "pending" | "error";
  /** Shown under the current step's title when `status` is `error`. */
  error?: string;
}

const DEFAULT_STEPS: StepperStep[] = [
  { id: "address", title: "Address", summary: "Mapo-gu, Seoul" },
  { id: "delivery", title: "Delivery", summary: "Tomorrow, 9–12" },
  { id: "payment", title: "Payment", summary: "Visa ending 4242" },
  { id: "review", title: "Review" },
];

const EASE = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** How long the line takes to reach the next step. */
const TRAVEL = 0.38;
const R = 16;
const RING = 2 * Math.PI * (R - 1);

interface NodeProps {
  n: number;
  state: "done" | "current" | "ahead";
  status: "idle" | "pending" | "error";
  /** Seconds before the node reacts, so the line gets there first. */
  wait: number;
}

/** A step's circle: number, spinner, check or error. */
function Node({ n, state, status, wait }: NodeProps) {
  const done = state === "done";
  const current = state === "current";
  const failed = current && status === "error";
  const pending = current && status === "pending";
  const swap = { duration: 0.2, ease: EASE_OUT, delay: wait };

  return (
    <span className="relative block size-8">
      <svg
        aria-hidden="true"
        className="absolute inset-0 -rotate-90"
        viewBox="0 0 32 32"
      >
        <circle
          className="fill-white stroke-zinc-300 dark:fill-zinc-950 dark:stroke-zinc-700"
          cx={R}
          cy={R}
          r={R - 1}
          strokeWidth="1.5"
        />
        {/* The line carries on around the circle when it arrives. */}
        <motion.circle
          animate={{ strokeDashoffset: state === "ahead" ? RING : 0 }}
          className={cn(
            "fill-none transition-[stroke] duration-200",
            failed
              ? "stroke-red-600 dark:stroke-red-500"
              : "stroke-zinc-900 dark:stroke-zinc-100",
            pending && "opacity-20"
          )}
          cx={R}
          cy={R}
          initial={false}
          r={R - 1}
          strokeDasharray={RING}
          strokeWidth="2"
          transition={{ duration: 0.32, ease: EASE_OUT, delay: wait }}
        />
        <motion.circle
          animate={{ scale: done ? 1 : 0.6, opacity: done ? 1 : 0 }}
          className="fill-zinc-900 dark:fill-zinc-100"
          cx={R}
          cy={R}
          initial={false}
          r={R}
          style={{ transformOrigin: "16px 16px" }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        />
      </svg>
      {pending ? (
        <svg
          aria-hidden="true"
          className="absolute inset-0 animate-spin text-zinc-900 [animation-duration:700ms] dark:text-zinc-100"
          viewBox="0 0 32 32"
        >
          <circle
            cx={R}
            cy={R}
            fill="none"
            r={R - 1}
            stroke="currentColor"
            strokeDasharray={`${RING * 0.25} ${RING}`}
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      ) : null}
      <motion.span
        animate={{ opacity: done || failed ? 0 : 1 }}
        className={cn(
          "absolute inset-0 flex items-center justify-center font-medium text-[13px] tabular-nums transition-colors duration-200",
          current
            ? "text-zinc-900 dark:text-zinc-50"
            : "text-zinc-500 dark:text-zinc-400"
        )}
        initial={false}
        transition={swap}
      >
        {n}
      </motion.span>
      <svg
        aria-hidden="true"
        className="absolute inset-0"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 32 32"
      >
        <motion.path
          animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }}
          className="stroke-white dark:stroke-zinc-900"
          d="M10.5 16.5 14.3 20.2 21.5 12.4"
          initial={false}
          transition={{
            pathLength: { duration: done ? 0.28 : 0.1, ease: EASE_OUT },
            opacity: { duration: 0.08 },
          }}
        />
        <motion.path
          animate={{ opacity: failed ? 1 : 0 }}
          className="stroke-red-600 dark:stroke-red-500"
          d="M16 10.5V17M16 21.2V21.3"
          initial={false}
          transition={{ duration: 0.15 }}
        />
      </svg>
    </span>
  );
}

/**
 * A stepper drawn with one line. It runs to the next step, goes around its
 * number, and leaves a check and the answer behind.
 */
export default function StepperLine({
  steps = DEFAULT_STEPS,
  value,
  defaultValue = 0,
  onValueChange,
  status = "idle",
  error = "Card declined",
  className,
  ...props
}: StepperLineProps) {
  const [inner, setInner] = useState(defaultValue);
  const index = value ?? inner;
  const reduced = useReducedMotion();
  const was = useRef(index);
  const forward = index >= was.current;
  useEffect(() => {
    was.current = index;
  }, [index]);
  const now = steps[Math.min(index, steps.length - 1)];
  const note = status === "error" ? error : undefined;

  return (
    <div {...props} className={cn("@container w-full", className)}>
      <ol
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
        }}
      >
        {steps.map((step, i) => {
          let state: "done" | "current" | "ahead" = "ahead";
          if (i < index) {
            state = "done";
          } else if (i === index) {
            state = "current";
          }
          const failed = state === "current" && status === "error";
          const under = failed ? error : step.summary;
          const showUnder = failed || (state === "done" && step.summary);
          const wait =
            state === "current" && forward && !reduced && i > 0
              ? TRAVEL * 0.85
              : 0;
          return (
            <li
              aria-current={state === "current" ? "step" : undefined}
              className="relative flex flex-col items-center"
              key={step.id}
            >
              {i > 0 ? (
                <span
                  aria-hidden
                  className="absolute top-[15px] right-[calc(50%+22px)] left-[calc(-50%+22px)] h-0.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
                >
                  <motion.span
                    animate={{ x: i <= index ? "0%" : "-101%" }}
                    className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                    initial={false}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { duration: TRAVEL, ease: EASE }
                    }
                  />
                </span>
              ) : null}
              <button
                className={cn(
                  "group relative flex w-full flex-col items-center gap-2.5 rounded-2xl pb-1 outline-none",
                  state === "done" ? "cursor-pointer" : "cursor-default"
                )}
                disabled={state !== "done"}
                onClick={() => {
                  setInner(i);
                  onValueChange?.(i);
                }}
                type="button"
              >
                <span className="rounded-full group-focus-visible:ring-2 group-focus-visible:ring-zinc-400 group-focus-visible:ring-offset-2 dark:group-focus-visible:ring-zinc-500 dark:group-focus-visible:ring-offset-zinc-950">
                  <Node n={i + 1} state={state} status={status} wait={wait} />
                </span>
                <span className="@md:block hidden w-full px-2 text-center">
                  <span
                    className={cn(
                      "block truncate font-medium text-[13px] transition-colors duration-200",
                      state === "ahead"
                        ? "text-zinc-500 dark:text-zinc-400"
                        : "text-zinc-900 dark:text-zinc-50"
                    )}
                  >
                    {step.title}
                  </span>
                  <motion.span
                    animate={{
                      opacity: showUnder ? 1 : 0,
                      y: showUnder ? 0 : -4,
                    }}
                    className={cn(
                      "mt-0.5 block h-4 truncate text-[12px] leading-4",
                      failed
                        ? "text-red-600 dark:text-red-400"
                        : "text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100"
                    )}
                    initial={false}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                  >
                    {under}
                  </motion.span>
                </span>
                <span className="sr-only">
                  {state === "done" ? "Done, press to edit" : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {/* On a phone the titles don't fit in a row: the current one goes below. */}
      <p className="mt-3 flex @md:hidden items-baseline justify-between gap-3 text-[14px]">
        <span className="truncate font-medium text-zinc-900 dark:text-zinc-50">
          {index >= steps.length ? "All done" : now?.title}
          {note ? (
            <span className="ml-2 font-normal text-red-600 dark:text-red-400">
              {note}
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {Math.min(index + 1, steps.length)} of {steps.length}
        </span>
      </p>
      <p aria-live="polite" className="sr-only">
        {note}
      </p>
    </div>
  );
}
