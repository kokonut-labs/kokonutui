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
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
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

export interface AIPlanProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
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
  ...props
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
  // Once you fold or open it yourself, finishing leaves it that way.
  const touched = useRef(false);
  useEffect(() => {
    if (!finished) {
      touched.current = false;
      setOpen(true);
      return;
    }
    const fold = setTimeout(() => {
      if (!touched.current) {
        setOpen(false);
      }
    }, 1200);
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
    status = `Done · ${steps.length} ${steps.length === 1 ? "step" : "steps"}`;
  } else if (failed) {
    status = "Stopped";
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={state}
        {...props}
        className={cn(
          "w-full max-w-md rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] dark:bg-white/[0.035] dark:ring-white/[0.04]",
          className
        )}
      >
        <div className="rounded-[18px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
          <button
            aria-controls={listId}
            aria-expanded={open}
            className="flex w-full items-end gap-3 rounded-[18px] px-4 pt-3.5 pb-3 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-orange-500/40"
            onClick={() => {
              touched.current = true;
              setOpen((o) => !o);
            }}
            type="button"
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                <svg
                  aria-hidden="true"
                  className="size-3 text-orange-500 dark:text-orange-400"
                  fill="none"
                  viewBox="0 0 12 12"
                >
                  <circle cx="2.5" cy="2.5" fill="currentColor" r="1.5" />
                  <circle
                    cx="9.5"
                    cy="9.5"
                    r="1.5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M4 2.5h3.5a2 2 0 0 1 0 4h-3a2 2 0 0 0 0 4H8"
                    stroke="currentColor"
                    strokeDasharray="1.6 1.4"
                    strokeLinecap="round"
                    strokeWidth="1.2"
                  />
                </svg>
                Plan
              </span>
              <span
                className="block truncate font-medium text-[14px] text-zinc-900 dark:text-zinc-100"
                title={shownTitle}
              >
                {shownTitle}
              </span>
            </span>
            <span className="flex h-5 shrink-0 items-center gap-2">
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
                  {drafting ? <Shimmer>{status}</Shimmer> : status}
                </motion.span>
              </AnimatePresence>
              <ChevronRight
                aria-hidden="true"
                className={cn(
                  "size-3.5 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                  open && "rotate-90"
                )}
              />
            </span>
          </button>

          <Segments drafting={drafting} folded={!open} steps={steps} />

          {/* Grows to fit as steps are written, folds when the plan is done. */}
          <Collapse id={listId} open={open}>
            <ol className="relative px-4 pt-2 pb-2">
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
            <Live
              drafting={drafting}
              failed={failed}
              finished={finished}
              steps={steps}
            />
          </Collapse>
        </div>
        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </MotionConfig>
  );
}

/**
 * One segment per step. Together they read as one orange-to-rose bar; the
 * running segment carries a light that sweeps across it.
 */
function Segments({
  steps,
  drafting,
  folded,
}: {
  steps: PlanStep[];
  drafting: boolean;
  folded: boolean;
}) {
  const count = steps.length;
  if (drafting) {
    // One bar while the plan is written, so segments don't resize per step.
    return (
      <div
        aria-hidden="true"
        className={cn(
          "px-4 transition-[padding] duration-300",
          folded ? "pb-4" : "pb-1"
        )}
      >
        <span className="relative block h-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.07]">
          <Sweep />
        </span>
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex gap-1 px-4 transition-[padding] duration-300",
        folded ? "pb-4" : "pb-1"
      )}
    >
      {steps.map((step, i) => (
        <motion.span
          animate={{ opacity: 1 }}
          className="relative h-1 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.07]"
          initial={{ opacity: 0 }}
          key={step.id}
          transition={{ duration: 0.2 }}
        >
          <span
            className={cn(
              "absolute inset-0 rounded-full transition-[clip-path] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
              step.status === "error" && "bg-rose-500",
              step.status === "done" || step.status === "error"
                ? "[clip-path:inset(0_0_0_0)]"
                : "[clip-path:inset(0_100%_0_0)]"
            )}
            style={{
              backgroundImage:
                step.status === "error"
                  ? undefined
                  : "linear-gradient(90deg, #fb923c, #f43f5e)",
              backgroundSize: `${count * 100}% 100%`,
              backgroundPosition: `${count > 1 ? (i / (count - 1)) * 100 : 0}% 0`,
            }}
          />
          {step.status === "running" && !drafting ? <Sweep /> : null}
        </motion.span>
      ))}
    </div>
  );
}

const HEIGHT_SPRING = { type: "spring", duration: 0.35, bounce: 0 } as const;

/**
 * Animates to its content's measured height, so the card grows smoothly as
 * steps arrive instead of stepping a row at a time. Starts at auto so the
 * first render matches the server.
 */
function Collapse({
  open,
  id,
  children,
}: {
  open: boolean;
  id: string;
  children: ReactNode;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useEffect(() => {
    const el = inner.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      animate={{ height: open ? height : 0, opacity: open ? 1 : 0 }}
      className="overflow-hidden"
      id={id}
      inert={!open}
      initial={false}
      transition={{ height: HEIGHT_SPRING, opacity: { duration: 0.2 } }}
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}

/**
 * One fixed line under the steps that says what is happening now. It swaps
 * its text in place, so the rows above never move.
 */
function Live({
  steps,
  drafting,
  finished,
  failed,
}: {
  steps: PlanStep[];
  drafting: boolean;
  finished: boolean;
  failed: boolean;
}) {
  const at = steps.findIndex((s) => s.status === "running");
  const running = at >= 0 ? steps[at] : undefined;
  let key = "idle";
  let text: ReactNode = null;
  if (drafting) {
    key = `draft-${steps.length}`;
    text = <Shimmer>{`Writing step ${Math.max(1, steps.length)}`}</Shimmer>;
  } else if (failed) {
    const stopped = steps.findIndex((s) => s.status === "error");
    key = "failed";
    text = (
      <span className="text-rose-600 dark:text-rose-400">
        Stopped at step {stopped + 1}
      </span>
    );
  } else if (finished) {
    key = "done";
    text = steps.length === 1 ? "Step done" : `All ${steps.length} steps done`;
  } else if (running) {
    key = `run-${running.id}`;
    text = (
      <>
        <span className="font-mono text-[11px] text-orange-700 tabular-nums dark:text-orange-400">
          {at + 1}
        </span>
        <Shimmer>{running.detail ?? running.title}</Shimmer>
      </>
    );
  }
  return (
    <div className="relative flex h-10 items-center overflow-hidden border-black/[0.06] border-t px-4 text-[12.5px] text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{
            opacity: 1,
            transform: "translateY(0px)",
            filter: "blur(0px)",
          }}
          className="flex min-w-0 items-center gap-2 truncate"
          exit={{
            opacity: 0,
            transform: "translateY(-6px)",
            filter: "blur(2px)",
          }}
          initial={{
            opacity: 0,
            transform: "translateY(6px)",
            filter: "blur(2px)",
          }}
          key={key}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/** An orange light that runs across the live segment, over and over. */
function Sweep() {
  return (
    <motion.span
      animate={{ transform: "translateX(100%)" }}
      className="absolute inset-y-0 left-0 w-full max-w-48 bg-gradient-to-r from-transparent via-orange-400 to-transparent motion-reduce:hidden dark:via-orange-300"
      initial={{ transform: "translateX(-100%)" }}
      transition={{
        duration: 1.1,
        ease: [0.65, 0, 0.35, 1],
        repeat: Number.POSITIVE_INFINITY,
        repeatDelay: 0.15,
      }}
    />
  );
}

/** Sweeps a highlight across text while it runs; off for reduced motion. */
function Shimmer({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1800, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className={cn(
        "bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-transparent [--base:#71717a] [background-image:linear-gradient(90deg,var(--base)_40%,#fb923c_50%,var(--base)_60%)] dark:[--base:#a1a1aa]",
        className
      )}
      ref={ref}
    >
      {children}
    </span>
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
            className="absolute top-8 bottom-[-8px] left-[11.5px] w-px bg-[repeating-linear-gradient(to_bottom,#e4e4e7_0_3px,transparent_3px_6px)] dark:bg-[repeating-linear-gradient(to_bottom,#3f3f46_0_3px,transparent_3px_6px)]"
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-8 bottom-[-8px] left-[11.5px] w-px origin-top bg-gradient-to-b from-orange-500 to-rose-500 transition-transform duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none dark:from-orange-400 dark:to-rose-400",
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
            "break-words text-[13.5px] leading-5 transition-colors duration-300",
            step.status === "pending" && "text-zinc-500 dark:text-zinc-400",
            running && "font-medium text-zinc-900 dark:text-zinc-50",
            step.status === "done" && "text-zinc-700 dark:text-zinc-300",
            step.status === "error" && "text-rose-700 dark:text-rose-300"
          )}
        >
          {running ? (
            <Shimmer className="[--base:#18181b] dark:[--base:#fafafa]">
              {step.title}
            </Shimmer>
          ) : (
            step.title
          )}
        </p>
      </div>
    </motion.li>
  );
}

/** The number, a ring that runs while the step does, then a drawn check. */
function Node({ status, index }: { status: PlanStepStatus; index: number }) {
  const arcId = useId();
  const shell =
    "absolute inset-0 flex items-center justify-center rounded-full transition-[opacity,background-color,box-shadow] duration-300";
  return (
    <>
      <span
        className={cn(
          shell,
          "bg-white font-medium text-[11px] tabular-nums dark:bg-zinc-900",
          status === "running"
            ? "text-orange-700 shadow-[0_0_0_4px_rgb(249_115_22/0.1)] ring-1 ring-orange-500/30 dark:text-orange-300 dark:shadow-[0_0_0_4px_rgb(251_146_60/0.12),0_0_16px_rgb(251_146_60/0.25)]"
            : "text-zinc-500 outline-dashed outline-1 outline-zinc-300 -outline-offset-1 dark:text-zinc-400 dark:outline-zinc-600",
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
          <defs>
            <linearGradient id={arcId} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <path
            d="M12 0.75A11.25 11.25 0 0 1 23.25 12"
            stroke={`url(#${arcId})`}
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
            : "bg-gradient-to-b from-orange-400 to-orange-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_3px_rgb(234_88_12/0.35)] dark:from-orange-400 dark:to-rose-500",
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
