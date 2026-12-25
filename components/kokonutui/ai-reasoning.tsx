"use client";

/**
 * @author: @kokonutui
 * @description: AI Reasoning
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight, FileText, Search } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ReasoningSource {
  /** The page's address. Its domain names the chip. */
  url: string;
  title?: string;
}

export interface ReasoningStep {
  /** Stable across renders. */
  id: string;
  /**
   * `thought` is the model's own text (an AI SDK `reasoning` part); `search`
   * and `read` are tool calls made while thinking.
   */
  kind: "thought" | "search" | "read";
  /** The thought, the search query, or what was read. */
  text: string;
  /** Pages a search found, shown as chips under it. */
  sources?: ReasoningSource[];
  /** Demo only: how long the step takes, in ms. */
  duration?: number;
}

export interface AIReasoningProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The steps so far, oldest first. A demo plays when omitted. */
  steps?: ReasoningStep[];
  /**
   * True while the model is still thinking: the last step is the live one
   * and the header counts the seconds. Ignored by the demo.
   */
  streaming?: boolean;
  /**
   * How long the model thought, in seconds, for a reply that was already
   * done when it mounted. Measured live otherwise.
   */
  seconds?: number;
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** The reply, shown once thinking ends. */
  answer?: React.ReactNode;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOLD_DELAY = 900;
const WORDS = /(\s+)/;
const WWW = /^www\./;

const DEMO_PROMPT =
  "Is it cheaper to fly Seoul to Bangkok midweek, or is that a myth?";

const DEMO_STEPS: ReasoningStep[] = [
  {
    id: "t1",
    kind: "thought",
    text: "The claim usually comes from US domestic routes. Seoul to Bangkok is a leisure route with a lot of low-cost carriers, so demand may peak on different days. I should look at actual fares across a month rather than trust the rule.",
    duration: 2600,
  },
  {
    id: "s1",
    kind: "search",
    text: "ICN to BKK fares by day of week",
    sources: [
      { url: "https://www.skyscanner.net/routes/icn/bkk", title: "Skyscanner" },
      { url: "https://www.google.com/travel/flights", title: "Google Flights" },
      { url: "https://www.kayak.com/flight-routes/ICN-BKK", title: "Kayak" },
    ],
    duration: 1500,
  },
  {
    id: "t2",
    kind: "thought",
    text: "Google's price graph shows Tuesday and Wednesday departures about 12% under Friday and Sunday for the next eight weeks. The gap is bigger on full-service carriers than on Jeju Air or T'way.",
    duration: 2400,
  },
  {
    id: "r1",
    kind: "read",
    text: "kayak.com, best time to book ICN–BKK",
    duration: 1200,
  },
  {
    id: "t3",
    kind: "thought",
    text: "Kayak agrees on the weekday and adds that the cheapest month is May. So it is real here, but small, and the return day matters as much as the outbound one.",
    duration: 2200,
  },
];

const DEMO_ANSWER =
  "It's real on this route, but modest. Leaving on a Tuesday or Wednesday is about 12% cheaper than a Friday over the next two months, mostly on Korean Air and Thai. Low-cost carriers barely change by day. Pick a midweek return too, since that is where most of the saving is.";

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(WWW, "");
  } catch {
    return url;
  }
};

/** A tint per site, from its name, so the same site keeps its colour. */
const TINTS = [
  "from-teal-400 to-teal-600",
  "from-sky-400 to-blue-600",
  "from-orange-400 to-orange-600",
  "from-violet-400 to-violet-600",
  "from-rose-400 to-rose-600",
];
const tintOf = (domain: string) =>
  TINTS[
    [...domain].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length
  ];

/** Plays the demo steps, revealing the live thought a few words at a time. */
function usePlayback(active: boolean) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!active || index >= DEMO_STEPS.length) {
      return;
    }
    const step = DEMO_STEPS[index];
    const total = step.duration ?? 1500;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / total);
      setProgress(t);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setIndex((i) => i + 1);
        setProgress(0);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, index]);

  const steps = DEMO_STEPS.slice(0, index + 1).map((step, i) => {
    if (i < index || step.kind !== "thought") {
      return step;
    }
    const words = step.text.split(WORDS);
    return {
      ...step,
      text: words.slice(0, Math.ceil(words.length * progress)).join(""),
    };
  });
  return { steps, streaming: index < DEMO_STEPS.length };
}

/**
 * Seconds spent thinking, counted live while `streaming`. Stretches add up,
 * so a pause in the middle doesn't start the count again.
 */
function useSeconds(streaming: boolean, given?: number) {
  const started = useRef<number | null>(streaming ? performance.now() : null);
  const spent = useRef(0);
  const [now, setNow] = useState(0);
  const [frozen, setFrozen] = useState<number | undefined>(given);

  useEffect(() => {
    if (!streaming) {
      if (started.current !== null) {
        spent.current += performance.now() - started.current;
        setFrozen(spent.current / 1000);
        started.current = null;
      }
      return;
    }
    started.current ??= performance.now();
    setFrozen(undefined);
    const tick = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(tick);
  }, [streaming]);

  if (streaming && started.current !== null) {
    return (spent.current + Math.max(0, now - started.current)) / 1000;
  }
  return frozen;
}

/** Folds the chain a beat after thinking ends; stays open while it runs. */
function useFold(streaming: boolean) {
  // Once you fold or open it yourself, finishing leaves it that way.
  const touched = useRef(false);
  const [doneAtMount] = useState(!streaming);
  const [open, setOpen] = useState(streaming);
  const [answered, setAnswered] = useState(!streaming);

  useEffect(() => {
    if (streaming) {
      touched.current = false;
      setOpen(true);
      setAnswered(false);
      return;
    }
    if (answered) {
      return;
    }
    const fold = setTimeout(() => {
      if (!touched.current) {
        setOpen(false);
      }
      setAnswered(true);
    }, FOLD_DELAY);
    return () => clearTimeout(fold);
  }, [streaming, answered]);

  const toggle = () => {
    touched.current = true;
    setOpen((o) => !o);
  };

  return { doneAtMount, open, toggle, answered };
}

export default function AIReasoning({
  steps: stepsProp,
  streaming: streamingProp = false,
  seconds: secondsProp,
  prompt,
  answer,
  className,
  ...props
}: AIReasoningProps) {
  const bodyId = useId();
  const isDemo = stepsProp === undefined;
  const demo = usePlayback(isDemo);
  const steps = stepsProp ?? demo.steps;
  const streaming = isDemo ? demo.streaming : streamingProp;
  const seconds = useSeconds(streaming, secondsProp);
  const { doneAtMount, open, toggle, answered } = useFold(streaming);
  const shownPrompt = prompt ?? (isDemo ? DEMO_PROMPT : undefined);
  const shownAnswer = answer ?? (isDemo ? DEMO_ANSWER : undefined);

  const searches = steps.filter((s) => s.kind !== "thought").length;
  const secs =
    seconds === undefined ? undefined : Math.max(1, Math.round(seconds));
  const summary = secs === undefined ? "Thought" : `Thought for ${secs}s`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={streaming ? "streaming" : "done"}
        {...props}
        className={cn("flex w-full max-w-md flex-col gap-4", className)}
      >
        {shownPrompt ? (
          <p className="max-w-[85%] self-end text-pretty rounded-2xl rounded-br-md bg-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug dark:bg-zinc-800 dark:text-zinc-100">
            {shownPrompt}
          </p>
        ) : null}

        <div>
          <Header
            bodyId={bodyId}
            lookups={searches}
            onToggle={toggle}
            open={open}
            seconds={seconds}
            streaming={streaming}
            summary={summary}
          />

          <AnimatePresence initial={false}>
            {open && steps.length > 0 ? (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                id={bodyId}
                initial={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
              >
                <ol className="pt-2">
                  {steps.map((step, i) => (
                    <Step
                      isLast={i === steps.length - 1}
                      key={step.id}
                      live={streaming && i === steps.length - 1}
                      step={step}
                      still={doneAtMount}
                    />
                  ))}
                </ol>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {answered && shownAnswer ? (
            <motion.div
              animate={{
                opacity: 1,
                filter: "blur(0px)",
                transform: "translateY(0px)",
              }}
              className="text-pretty text-[15px] text-zinc-800 leading-7 dark:text-zinc-200"
              initial={
                doneAtMount
                  ? false
                  : {
                      opacity: 0,
                      filter: "blur(4px)",
                      transform: "translateY(4px)",
                    }
              }
              transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.1 }}
            >
              {shownAnswer}
            </motion.div>
          ) : null}
        </AnimatePresence>
        <p aria-live="polite" className="sr-only">
          {streaming ? "Thinking" : summary}
        </p>
      </div>
    </MotionConfig>
  );
}

function Header({
  bodyId,
  open,
  streaming,
  seconds,
  summary,
  lookups,
  onToggle,
}: {
  bodyId: string;
  open: boolean;
  streaming: boolean;
  seconds?: number;
  summary: string;
  lookups: number;
  onToggle: () => void;
}) {
  return (
    <button
      aria-controls={bodyId}
      aria-expanded={open}
      className="group flex h-7 items-center gap-2 rounded-md text-[13px] outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500/40"
      onClick={onToggle}
      type="button"
    >
      <Glyph streaming={streaming} />
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{
            opacity: 1,
            transform: "translateY(0px)",
            filter: "blur(0px)",
          }}
          className={cn(
            "font-medium transition-colors duration-150",
            streaming
              ? "text-zinc-900 dark:text-zinc-100"
              : "text-zinc-600 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100"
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
          key={streaming ? "thinking" : "thought"}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {streaming ? <Shimmer>Thinking</Shimmer> : summary}
        </motion.span>
      </AnimatePresence>
      {streaming && seconds !== undefined ? (
        <span className="font-mono text-[11.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {Math.floor(seconds)}s
        </span>
      ) : null}
      {!streaming && lookups > 0 ? (
        <span className="text-zinc-500 dark:text-zinc-400">
          · {lookups} {lookups === 1 ? "lookup" : "lookups"}
        </span>
      ) : null}
      <ChevronRight
        aria-hidden="true"
        className={cn(
          "size-3.5 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] dark:text-zinc-500",
          open && "rotate-90"
        )}
      />
    </button>
  );
}

const VERBS = {
  search: ["Searched", "Searching"],
  read: ["Read", "Reading"],
  thought: ["Thought", "Thinking"],
} as const;

function SourceChips({
  sources,
  still,
}: {
  sources: ReasoningSource[];
  still: boolean;
}) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {sources.map((source, i) => {
        const domain = domainOf(source.url);
        return (
          <motion.a
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            className="flex h-6 max-w-full items-center gap-1.5 rounded-full bg-white pr-2.5 pl-1 text-[12px] text-zinc-600 shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-hidden ring-1 ring-black/[0.07] transition-colors duration-150 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:bg-white/[0.04] dark:text-zinc-300 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] dark:ring-white/[0.08] dark:hover:bg-white/[0.08] dark:hover:text-white"
            href={source.url}
            initial={
              still ? false : { opacity: 0, transform: "translateY(3px)" }
            }
            key={source.url}
            rel="noopener noreferrer"
            target="_blank"
            transition={{ duration: 0.25, ease: EASE_OUT, delay: i * 0.05 }}
          >
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-b font-semibold text-[9px] text-white uppercase shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]",
                tintOf(domain)
              )}
            >
              {[...domain][0] ?? "?"}
            </span>
            <span className="min-w-0 truncate">
              {source.title || domain || "Untitled source"}
            </span>
          </motion.a>
        );
      })}
    </div>
  );
}

const SPARK =
  "M8 0C8.5 4.4 11.6 7.5 16 8C11.6 8.5 8.5 11.6 8 16C7.5 11.6 4.4 8.5 0 8C4.4 7.5 7.5 4.4 8 0Z";

/**
 * A four-point spark. While thinking it turns a quarter at a time, lit teal
 * to sky, with a small spark that winks beside it. Done, it rests grey.
 */
function Glyph({ streaming }: { streaming: boolean }) {
  const id = useId();
  return (
    <span
      aria-hidden="true"
      className="relative flex size-5 items-center justify-center"
    >
      <motion.svg
        animate={
          streaming
            ? {
                rotate: [0, 45, 90],
                scale: [1, 0.8, 1],
              }
            : { rotate: 0, scale: 1 }
        }
        aria-hidden="true"
        className="size-[15px]"
        transition={
          streaming
            ? {
                duration: 0.7,
                ease: [0.65, 0, 0.35, 1],
                repeat: Number.POSITIVE_INFINITY,
                repeatDelay: 0.45,
              }
            : { duration: 0.3, ease: EASE_OUT }
        }
        viewBox="0 0 16 16"
      >
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="55%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <path className="fill-zinc-400 dark:fill-zinc-500" d={SPARK} />
        <path
          className="transition-opacity duration-300"
          d={SPARK}
          fill={`url(#${id})`}
          opacity={streaming ? 1 : 0}
        />
      </motion.svg>
      {streaming ? (
        <motion.svg
          animate={{
            opacity: [0, 1, 0],
            scale: [0.4, 1, 0.4],
          }}
          aria-hidden="true"
          className="absolute top-0 right-0 size-[6px] text-sky-400 motion-reduce:hidden"
          transition={{
            duration: 1.15,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
            delay: 0.35,
          }}
          viewBox="0 0 16 16"
        >
          <path d={SPARK} fill="currentColor" />
        </motion.svg>
      ) : null}
    </span>
  );
}

function StepNode({
  kind,
  live,
}: {
  kind: ReasoningStep["kind"];
  live: boolean;
}) {
  const Icon = kind === "search" ? Search : FileText;
  return (
    <span className="relative flex h-6 w-5 shrink-0 items-center justify-center">
      {live ? <Orbit /> : null}
      {kind === "thought" ? (
        <span
          className={cn(
            "relative size-[7px] rounded-full transition-[background-color,box-shadow] duration-300",
            live
              ? "bg-teal-500 dark:bg-teal-400"
              : "bg-zinc-300 dark:bg-zinc-600"
          )}
        />
      ) : (
        <Icon
          className={cn(
            "relative transition-[color,width,height] duration-300",
            live ? "size-3" : "size-3.5",
            live
              ? "text-teal-600 dark:text-teal-400"
              : "text-zinc-400 dark:text-zinc-500"
          )}
        />
      )}
    </span>
  );
}

/** A teal comet that circles the live step. */
function Orbit() {
  return (
    <motion.span
      animate={{ rotate: 360 }}
      aria-hidden="true"
      className="absolute top-1/2 left-1/2 -mt-[9px] -ml-[9px] size-[18px] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgb(45_212_191/0.15)_120deg,rgb(20_184_166)_330deg,transparent_331deg)] [mask:radial-gradient(circle,transparent_7px,#000_7.5px)]"
      transition={{
        duration: 0.9,
        ease: "linear",
        repeat: Number.POSITIVE_INFINITY,
      }}
    />
  );
}

/** Sweeps a teal light across text while it runs; off for reduced motion. */
function Shimmer({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1600, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-transparent [--base:#18181b] [background-image:linear-gradient(90deg,var(--base)_38%,#2dd4bf_50%,var(--base)_62%)] dark:[--base:#f4f4f5]"
      ref={ref}
    >
      {children}
    </span>
  );
}

function Step({
  step,
  live,
  isLast,
  still,
}: {
  step: ReasoningStep;
  live: boolean;
  isLast: boolean;
  still: boolean;
}) {
  return (
    <motion.li
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="relative flex list-none gap-3 pb-3 last:pb-1"
      data-kind={step.kind}
      data-state={live ? "live" : "done"}
      initial={still ? false : { opacity: 0, transform: "translateY(4px)" }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      {/* The thread between steps. It draws down from the node above. */}
      {isLast ? null : (
        <motion.span
          animate={{ transform: "scaleY(1)" }}
          aria-hidden="true"
          className="absolute top-[22px] bottom-0 left-[9.5px] w-px origin-top bg-gradient-to-b from-zinc-200 to-zinc-200/40 dark:from-zinc-700 dark:to-zinc-700/30"
          initial={still ? false : { transform: "scaleY(0)" }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
        />
      )}
      <StepNode kind={step.kind} live={live} />
      <div className="min-w-0 flex-1 pt-[2px]">
        {step.kind === "thought" ? (
          <p
            className={cn(
              "text-pretty text-[13.5px] leading-[22px] transition-colors duration-500",
              live
                ? "text-zinc-700 dark:text-zinc-300"
                : "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {step.text}
          </p>
        ) : (
          <p className="flex min-w-0 items-baseline gap-2 text-[13px] leading-[22px]">
            <span
              className={cn(
                "shrink-0 transition-colors duration-300",
                live
                  ? "text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-600 dark:text-zinc-400"
              )}
            >
              {VERBS[step.kind][live ? 1 : 0]}
            </span>
            <span
              className={cn(
                "min-w-0 truncate",
                live
                  ? "text-zinc-500 dark:text-zinc-400"
                  : "text-zinc-500 dark:text-zinc-400"
              )}
            >
              {live ? <Shimmer>{step.text}</Shimmer> : step.text}
            </span>
          </p>
        )}
        {step.sources && step.sources.length > 0 && !live ? (
          <SourceChips sources={step.sources} still={still} />
        ) : null}
      </div>
    </motion.li>
  );
}
