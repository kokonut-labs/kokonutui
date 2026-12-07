"use client";

/**
 * @author: @kokonutui
 * @description: AI Plan
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

export type PlanStepStatus = "pending" | "running" | "done" | "error";

export interface PlanStep {
  /** Stable across renders. */
  id: string;
  title: string;
  /** What the step is doing right now, shown under it while it runs. */
  detail?: string;
  status: PlanStepStatus;
}

export interface AIPlanProps {
  /** What the plan is for, e.g. "Launch the spring sale". */
  title?: string;
  /** The steps, in order. A demo plays when omitted. */
  steps?: PlanStep[];
  /**
   * True while the agent is still writing the plan. The steps arrive as
   * text, and the progress rail waits until it is done.
   */
  drafting?: boolean;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const ROW = 40;
const WORDS = /(\s+)/;

const DEMO_TITLE = "Launch the spring sale email";

const DEMO_STEPS: { title: string; detail: string }[] = [
  {
    title: "Pull last spring's results",
    detail: "Reading 1,284 orders from March",
  },
  {
    title: "Pick who gets it",
    detail: "Customers who bought twice, 3,410 people",
  },
  {
    title: "Draft the email",
    detail: "Subject line, three products, one code",
  },
  { title: "Schedule it", detail: "Tuesday 9:00 in each customer's time zone" },
  {
    title: "Report after a day",
    detail: "Opens, clicks and orders against last year",
  },
];

const TYPE_MS = 420;
const STEP_MS = 1700;

/**
 * The demo: the plan is written step by step, then worked through, then
 * starts over after a pause.
 */
function useDemo(active: boolean) {
  const [tick, setTick] = useState(0);
  const typing = DEMO_STEPS.length * 4;
  const working = DEMO_STEPS.length;

  useEffect(() => {
    if (!active) {
      return;
    }
    const drafting = tick < typing;
    const delay = drafting ? TYPE_MS / 4 : STEP_MS;
    const next = setTimeout(
      () => setTick((t) => (t >= typing + working + 3 ? 0 : t + 1)),
      tick === typing ? 700 : delay
    );
    return () => clearTimeout(next);
  }, [active, tick, typing, working]);

  if (tick < typing) {
    const written = Math.floor(tick / 4);
    const part = (tick % 4) / 4;
    const steps: PlanStep[] = DEMO_STEPS.slice(0, written + 1).map(
      (step, i) => {
        const words = step.title.split(WORDS);
        return {
          id: `s${i}`,
          title:
            i < written
              ? step.title
              : words
                  .slice(0, Math.max(1, Math.ceil(words.length * part)))
                  .join(""),
          status: "pending",
        };
      }
    );
    return { steps, drafting: true };
  }
  const current = tick - typing;
  const steps: PlanStep[] = DEMO_STEPS.map((step, i) => {
    let status: PlanStepStatus = "pending";
    if (i < current) {
      status = "done";
    } else if (i === current) {
      status = "running";
    }
    return { id: `s${i}`, title: step.title, detail: step.detail, status };
  });
  return { steps, drafting: false };
}

export default function AIPlan({
  title,
  steps: stepsProp,
  drafting: draftingProp = false,
  className,
}: AIPlanProps) {
  const listId = useId();
  const isDemo = stepsProp === undefined;
  const demo = useDemo(isDemo);
  const steps = stepsProp ?? demo.steps;
  const drafting = isDemo ? demo.drafting : draftingProp;
  const shownTitle = title ?? (isDemo ? DEMO_TITLE : undefined);

  const done = steps.filter((s) => s.status === "done").length;
  const failed = steps.some((s) => s.status === "error");
  const finished = !drafting && steps.length > 0 && done === steps.length;
  const current = steps.findIndex((s) => s.status === "running");
  // How far down the rail is filled: to the running step, or past the last
  // finished one.
  const reach = current >= 0 ? current : done - 1;

  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!finished) {
      setOpen(true);
      return;
    }
    const fold = setTimeout(() => setOpen(false), 1200);
    return () => clearTimeout(fold);
  }, [finished]);

  let state = "running";
  if (drafting) {
    state = "drafting";
  } else if (finished) {
    state = "done";
  }

  let status = `Step ${Math.min(done + 1, steps.length)} of ${steps.length}`;
  if (drafting) {
    status = "Writing the plan";
  } else if (finished) {
    status = `Done · ${steps.length} steps`;
  } else if (failed) {
    status = "Stopped";
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "w-full max-w-md rounded-[22px] bg-black/[0.04] p-1 dark:bg-white/[0.04]",
          className
        )}
        data-state={state}
      >
        <div className="rounded-[18px] bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10">
          <button
            aria-controls={listId}
            aria-expanded={open}
            className="flex w-full items-center gap-3 rounded-[18px] px-4 pt-3.5 pb-3 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-orange-500/40"
            disabled={!finished}
            onClick={() => setOpen((o) => !o)}
            type="button"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] text-zinc-400 dark:text-zinc-500">
                Plan
              </span>
              <span className="block truncate font-medium text-[14px] text-zinc-900 dark:text-zinc-100">
                {shownTitle}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px)",
                    filter: "blur(0px)",
                  }}
                  className={cn(
                    "text-[12px] tabular-nums",
                    failed
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-zinc-500 dark:text-zinc-400"
                  )}
                  exit={{
                    opacity: 0,
                    transform: "translateY(-4px)",
                    filter: "blur(2px)",
                  }}
                  initial={{
                    opacity: 0,
                    transform: "translateY(4px)",
                    filter: "blur(2px)",
                  }}
                  key={status}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  {status}
                </motion.span>
              </AnimatePresence>
              {finished ? (
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                    open && "rotate-90"
                  )}
                />
              ) : null}
            </span>
          </button>

          <Segments drafting={drafting} folded={!open} steps={steps} />

          <AnimatePresence initial={false}>
            {open ? (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                id={listId}
                initial={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
              >
                <div className="relative px-4 pt-2 pb-3">
                  <ol>
                    {steps.map((step, i) => (
                      <Row
                        filled={!drafting && i < reach}
                        index={i}
                        isLast={i === steps.length - 1}
                        key={step.id}
                        step={step}
                      />
                    ))}
                  </ol>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </MotionConfig>
  );
}

/** One segment per step: they fill as steps finish, the running one pulses. */
function Segments({
  steps,
  drafting,
  folded,
}: {
  steps: PlanStep[];
  drafting: boolean;
  folded: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex gap-1 px-4 transition-[padding] duration-300",
        folded ? "pb-4" : "pb-1"
      )}
    >
      {steps.map((step) => (
        <motion.span
          animate={{ opacity: 1 }}
          className="relative h-1 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
          initial={{ opacity: 0 }}
          key={step.id}
          transition={{ duration: 0.2 }}
        >
          <span
            className={cn(
              "absolute inset-0 rounded-full transition-[clip-path,background-color] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
              step.status === "error"
                ? "bg-rose-500"
                : "bg-orange-500 dark:bg-orange-400",
              step.status === "done" || step.status === "error"
                ? "[clip-path:inset(0_0_0_0)]"
                : "[clip-path:inset(0_100%_0_0)]"
            )}
          />
          {step.status === "running" && !drafting ? (
            <motion.span
              animate={{ opacity: [0.15, 0.5, 0.15] }}
              className="absolute inset-0 rounded-full bg-orange-500 dark:bg-orange-400"
              transition={{
                duration: 1.4,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
              }}
            />
          ) : null}
        </motion.span>
      ))}
    </div>
  );
}

function Row({
  step,
  index,
  isLast,
  filled,
}: {
  step: PlanStep;
  index: number;
  isLast: boolean;
  /** The rail below this step is filled: the work has moved past it. */
  filled: boolean;
}) {
  const running = step.status === "running";
  return (
    <motion.li
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="relative flex list-none items-start gap-3"
      data-state={step.status}
      initial={{ opacity: 0, transform: "translateY(4px)" }}
      style={{ minHeight: ROW }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      {isLast ? null : (
        <>
          <span
            aria-hidden="true"
            className="absolute top-8 bottom-[-8px] left-[11.5px] w-px bg-zinc-200 dark:bg-zinc-700/80"
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-8 bottom-[-8px] left-[11.5px] w-px origin-top bg-orange-500 transition-transform duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none dark:bg-orange-400",
              filled ? "scale-y-100" : "scale-y-0"
            )}
          />
        </>
      )}
      <span className="relative z-10 mt-2 flex size-6 shrink-0 items-center justify-center">
        <Node index={index} status={step.status} />
      </span>
      <div className="min-w-0 flex-1 pt-[9px] pb-2">
        <p
          className={cn(
            "text-[13.5px] leading-5 transition-colors duration-300",
            step.status === "pending" && "text-zinc-500 dark:text-zinc-400",
            running && "font-medium text-zinc-900 dark:text-zinc-50",
            step.status === "done" && "text-zinc-700 dark:text-zinc-300",
            step.status === "error" && "text-rose-700 dark:text-rose-300"
          )}
        >
          {step.title}
        </p>
        <AnimatePresence initial={false}>
          {running && step.detail ? (
            <motion.p
              animate={{ height: "auto", opacity: 1, filter: "blur(0px)" }}
              className="overflow-hidden text-[12.5px] text-zinc-500 leading-5 dark:text-zinc-400"
              exit={{ height: 0, opacity: 0, filter: "blur(2px)" }}
              initial={{ height: 0, opacity: 0, filter: "blur(2px)" }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {step.detail}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

/** The number, a ring that runs while the step does, then a drawn check. */
function Node({ status, index }: { status: PlanStepStatus; index: number }) {
  const shell =
    "absolute inset-0 flex items-center justify-center rounded-full transition-[opacity,background-color,box-shadow] duration-300";
  return (
    <>
      <span
        className={cn(
          shell,
          "bg-white font-medium text-[11px] tabular-nums ring-1 dark:bg-zinc-900",
          status === "running"
            ? "text-orange-600 ring-orange-500/40 dark:text-orange-400"
            : "text-zinc-400 ring-zinc-200 dark:text-zinc-500 dark:ring-zinc-700",
          status === "done" || status === "error" ? "opacity-0" : "opacity-100"
        )}
      >
        {index + 1}
      </span>
      {status === "running" ? (
        <motion.svg
          animate={{ rotate: 360 }}
          aria-hidden="true"
          className="absolute inset-0 size-6 text-orange-500 dark:text-orange-400"
          fill="none"
          transition={{
            duration: 0.9,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
          viewBox="0 0 24 24"
        >
          <path
            d="M12 0.5a11.5 11.5 0 0 1 11.5 11.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </motion.svg>
      ) : null}
      <span
        className={cn(
          shell,
          status === "error"
            ? "bg-rose-500 text-white"
            : "bg-orange-500 text-white dark:bg-orange-400 dark:text-zinc-950",
          status === "done" || status === "error" ? "opacity-100" : "opacity-0"
        )}
      >
        {status === "error" ? (
          <X className="size-3" strokeWidth={3} />
        ) : (
          <svg
            aria-hidden="true"
            className="size-3"
            fill="none"
            viewBox="0 0 12 12"
          >
            <motion.path
              animate={{ pathLength: status === "done" ? 1 : 0 }}
              d="M2.5 6.2 5 8.6l4.5-5"
              initial={false}
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.1 }}
            />
          </svg>
        )}
      </span>
    </>
  );
}
