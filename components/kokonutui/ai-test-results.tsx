"use client";

/**
 * @author: @kokonutui
 * @description: AI Test Results
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, ChevronRight, Minus, RotateCcw, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type TestStatus = "pending" | "running" | "pass" | "fail" | "skip";

export interface TestCase {
  name: string;
  status: TestStatus;
  /** For a failure: the message, and the values the assertion compared. */
  error?: { message: string; expected?: string; received?: string };
}

export interface TestSuite {
  /** Stable across renders, e.g. the file path. */
  id: string;
  /** The file or describe block, e.g. `pricing.test.ts`. */
  name: string;
  tests: TestCase[];
  /** How long the suite took, in ms. */
  duration?: number;
}

export interface AITestResultsProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The suites, in the order they ran. A demo run plays when omitted. */
  suites?: TestSuite[];
  /** The command that ran them, shown in the header. */
  command?: string;
  /** Runs the tests again. Shows a Run again action (⌘↵) once a run ends. */
  onRerun?: () => void;
  className?: string;
}

const APPLE = /Mac|iPhone|iPad/;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const pass = (name: string) => ({ name, result: "pass" as const });

interface DemoSuite {
  id: string;
  name: string;
  duration: number;
  tests: (Omit<TestCase, "status"> & { result: "pass" | "fail" | "skip" })[];
}

const DEMO_SUITES: DemoSuite[] = [
  {
    id: "cart",
    name: "cart.test.ts",
    duration: 112,
    tests: [
      pass("adds an item"),
      pass("merges the same item"),
      pass("removes an item"),
      pass("keeps the cart after sign in"),
      pass("caps quantity at stock"),
      pass("empties after checkout"),
    ],
  },
  {
    id: "pricing",
    name: "pricing.test.ts",
    duration: 86,
    tests: [
      pass("sums line items"),
      pass("rounds to the cent"),
      {
        name: "applies PRO25 to the total",
        result: "fail",
        error: {
          message: "expect(total).toBe(119.25)",
          expected: "119.25",
          received: "159",
        },
      },
      pass("rejects an expired code"),
      {
        name: "stacks the team discount",
        result: "fail",
        error: {
          message: "expect(total).toBe(374.25)",
          expected: "374.25",
          received: "499",
        },
      },
      pass("adds tax by country"),
      pass("shows zero for free items"),
    ],
  },
  {
    id: "orders",
    name: "orders.test.ts",
    duration: 204,
    tests: [
      pass("creates an order"),
      pass("reads an order"),
      pass("totals an old order without a cart"),
      pass("lists orders newest first"),
      pass("refunds in full"),
      pass("refunds in part"),
      pass("emails a receipt"),
      pass("hides other people's orders"),
    ],
  },
  {
    id: "email",
    name: "email.test.ts",
    duration: 41,
    tests: [
      pass("renders the receipt"),
      pass("renders the refund"),
      { name: "sends through the live mailer", result: "skip" },
      pass("uses the buyer's language"),
    ],
  },
];

/** Runs the demo tests one by one, then starts over after a pause. */
function useDemo(active: boolean) {
  const total = DEMO_SUITES.reduce((n, s) => n + s.tests.length, 0);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    const next = setTimeout(
      () => setDone((d) => (d > total ? 0 : d + 1)),
      done > total ? 6000 : 140 + Math.random() * 200
    );
    return () => clearTimeout(next);
  }, [active, done, total]);

  let seen = 0;
  const suites = DEMO_SUITES.flatMap<TestSuite>((suite) => {
    const first = seen;
    seen += suite.tests.length;
    if (first > done) {
      return [];
    }
    return [
      {
        id: suite.id,
        name: suite.name,
        duration: seen <= done ? suite.duration : undefined,
        tests: suite.tests.map(({ result, ...test }, i) => {
          let status: TestStatus = "pending";
          if (first + i < done) {
            status = result;
          } else if (first + i === done) {
            status = "running";
          }
          return { ...test, status };
        }),
      },
    ];
  });
  return { suites, restart: () => setDone(0) };
}

const count = (suites: TestSuite[], status: TestStatus) =>
  suites.reduce(
    (n, s) => n + s.tests.filter((t) => t.status === status).length,
    0
  );

export default function AITestResults({
  suites: suitesProp,
  command = "bun test",
  onRerun,
  className,
  ...props
}: AITestResultsProps) {
  const isDemo = suitesProp === undefined;
  const demo = useDemo(isDemo);
  const suites = suitesProp ?? demo.suites;
  const rerun = onRerun ?? (isDemo ? demo.restart : undefined);
  const all = suites.flatMap((s) => s.tests);
  const passed = count(suites, "pass");
  const failed = count(suites, "fail");
  const skipped = count(suites, "skip");
  // Nothing has reported yet: started, not passed.
  const running =
    all.length === 0 ||
    all.some((t) => t.status === "running" || t.status === "pending");
  const ms = suites.reduce((n, s) => n + (s.duration ?? 0), 0);
  // The demo only knows its tests as they start, so it reserves the bar.
  const slots = isDemo
    ? DEMO_SUITES.reduce((n, s) => n + s.tests.length, 0)
    : all.length;

  let state = "passed";
  let headerStatus: TestStatus = "pass";
  if (running) {
    state = "running";
    headerStatus = "running";
  } else if (failed > 0) {
    state = "failed";
    headerStatus = "fail";
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={state}
        {...props}
        className={cn(
          "w-full max-w-lg rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] dark:bg-white/[0.035] dark:ring-white/[0.04]",
          className
        )}
      >
        <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] dark:ring-white/[0.08]">
          <div className="flex h-11 items-center gap-2.5 px-3.5">
            <SuiteIcon status={headerStatus} />
            <code
              className="min-w-0 truncate font-mono text-[12.5px] text-zinc-900 dark:text-zinc-100"
              title={command}
            >
              {command}
            </code>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] tabular-nums">
              <Stat tone="pass">{`${passed} passed`}</Stat>
              {failed > 0 ? (
                <Stat tone="fail">{`${failed} failed`}</Stat>
              ) : null}
              {skipped > 0 ? (
                <span className="hidden sm:inline">
                  <Stat tone="skip">{`${skipped} skipped`}</Stat>
                </span>
              ) : null}
            </span>
          </div>

          <Ticks running={running} slots={slots} tests={all} />

          <ul className="border-black/[0.06] border-t px-1.5 py-1.5 dark:border-white/[0.06]">
            <AnimatePresence initial={false}>
              {suites.map((suite) => (
                <Suite key={suite.id} suite={suite} />
              ))}
            </AnimatePresence>
          </ul>

          <Footer
            done={
              all.length -
              all.filter(
                (t) => t.status === "running" || t.status === "pending"
              ).length
            }
            ms={ms}
            onRerun={rerun}
            running={running}
            total={slots}
          />
        </div>
        <p aria-live="polite" className="sr-only">
          {running
            ? ""
            : `${passed} passed, ${failed} failed, ${skipped} skipped`}
        </p>
      </div>
    </MotionConfig>
  );
}

const TICK = {
  pass: "bg-gradient-to-b from-emerald-300 to-emerald-500 dark:from-emerald-300 dark:to-emerald-500",
  fail: "bg-gradient-to-b from-rose-400 to-rose-500",
  skip: "bg-zinc-300 dark:bg-zinc-600",
  running: "animate-pulse bg-zinc-400 dark:bg-zinc-500",
  pending: "opacity-0",
} as const;

/**
 * One tick per test, filling in as each one finishes. When the run ends a
 * single light passes over the bar.
 */
function Ticks({
  tests,
  slots,
  running,
}: {
  tests: TestCase[];
  slots: number;
  running: boolean;
}) {
  const [runs, setRuns] = useState(0);
  const was = useRef(running);
  useEffect(() => {
    if (was.current && !running) {
      setRuns((r) => r + 1);
    }
    was.current = running;
  }, [running]);
  return (
    <div aria-hidden="true" className="relative px-3.5 pb-3">
      <div className="relative flex h-3.5 gap-[3px] overflow-hidden">
        {Array.from({ length: Math.max(slots, tests.length) }, (_, i) => {
          const status = tests[i]?.status ?? "pending";
          return (
            <span
              className="relative h-full flex-1 overflow-hidden rounded-[3px] bg-zinc-100 dark:bg-white/[0.06]"
              // biome-ignore lint/suspicious/noArrayIndexKey: one tick per test slot
              key={i}
            >
              <span
                className={cn(
                  "absolute inset-0 origin-bottom shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                  TICK[status],
                  status === "pending" || status === "running"
                    ? "scale-y-[0.35]"
                    : "scale-y-100"
                )}
              />
            </span>
          );
        })}
        {runs > 0 ? (
          <motion.span
            animate={{ x: "400%", opacity: [0, 1, 0] }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/40"
            initial={{ x: "-100%", opacity: 0 }}
            key={runs}
            transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
          />
        ) : null}
      </div>
    </div>
  );
}

function Stat({
  tone,
  children,
}: {
  tone: "pass" | "fail" | "skip";
  children: string;
}) {
  return (
    <span
      className={cn(
        "flex h-5 items-center gap-1 rounded-full px-2 ring-1 ring-inset",
        tone === "pass" &&
          "bg-emerald-500/[0.08] text-emerald-700 ring-emerald-500/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
        tone === "fail" &&
          "bg-rose-500/[0.08] text-rose-700 ring-rose-500/15 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20",
        tone === "skip" &&
          "bg-zinc-500/[0.06] text-zinc-500 ring-zinc-500/10 dark:text-zinc-400"
      )}
    >
      {children}
    </span>
  );
}

/** Sweeps a light across text while it runs; off for reduced motion. */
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
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-transparent [--base:#71717a] [background-image:linear-gradient(90deg,var(--base)_38%,#10b981_50%,var(--base)_62%)] dark:[--base:#a1a1aa] dark:[background-image:linear-gradient(90deg,var(--base)_38%,#6ee7b7_50%,var(--base)_62%)]"
      ref={ref}
    >
      {children}
    </span>
  );
}

/** True on Apple devices, where shortcuts use ⌘ instead of Ctrl. Starts true
 * so the server render matches, then checks once mounted. */
function useIsMac() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(APPLE.test(navigator.userAgent));
  }, []);
  return mac;
}

/** How far the run got on the left; Run again on the right once it ends. */
function Footer({
  running,
  done,
  total,
  ms,
  onRerun,
}: {
  running: boolean;
  done: number;
  total: number;
  ms: number;
  onRerun?: () => void;
}) {
  const mac = useIsMac();
  const bar = useRef<HTMLDivElement>(null);
  const rerun = useRef(onRerun);
  rerun.current = running ? undefined : onRerun;
  // ⌘↵ runs the tests again while focus is inside the card.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const card = bar.current?.parentElement;
      if (
        card?.contains(document.activeElement) &&
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter"
      ) {
        event.preventDefault();
        rerun.current?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="flex h-10 items-center gap-2 border-black/[0.06] border-t pr-1.5 pl-3.5 text-[12px] dark:border-white/[0.06]"
      ref={bar}
    >
      <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
        {running ? (
          <Shimmer>
            {total === 0
              ? "Starting"
              : `Running ${Math.min(done + 1, total)} of ${total}`}
          </Shimmer>
        ) : (
          `Ran ${total} ${total === 1 ? "test" : "tests"} in ${(ms / 1000).toFixed(2)}s`
        )}
      </span>
      {onRerun ? (
        <button
          // Not `disabled`, which would drop the focus the shortcut needs.
          aria-disabled={running}
          className="ml-auto flex h-7 items-center gap-1.5 rounded-lg px-2 text-zinc-600 outline-hidden transition-[color,background-color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-emerald-500/40 aria-disabled:pointer-events-none aria-disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
          onClick={() => rerun.current?.()}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Run again
          <span
            aria-hidden="true"
            className="flex h-[18px] items-center rounded-[5px] bg-white px-1 font-sans text-[10.5px] text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_0_rgb(0_0_0/0.08)] dark:bg-white/[0.06] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.06)] [@media(pointer:coarse)]:hidden"
          >
            {mac ? "⌘↵" : "Ctrl+↵"}
          </span>
        </button>
      ) : null}
    </div>
  );
}

function SuiteIcon({ status }: { status: TestStatus }) {
  if (status === "running" || status === "pending") {
    return (
      <motion.svg
        animate={{ rotate: 360 }}
        aria-hidden="true"
        className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
        fill="none"
        transition={{
          duration: 0.7,
          ease: "linear",
          repeat: Number.POSITIVE_INFINITY,
        }}
        viewBox="0 0 16 16"
      >
        <circle
          cx="8"
          cy="8"
          opacity="0.15"
          r="6.25"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
      </motion.svg>
    );
  }
  const map = {
    pass: {
      Icon: Check,
      className:
        "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]",
    },
    fail: {
      Icon: X,
      className:
        "bg-gradient-to-b from-rose-400 to-rose-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]",
    },
    skip: { Icon: Minus, className: "bg-zinc-300 text-white dark:bg-zinc-600" },
  } as const;
  const { Icon, className } = map[status];
  return (
    <motion.span
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full",
        className
      )}
      initial={{ opacity: 0, scale: 0.85 }}
      key={status}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      <Icon className="size-2.5" strokeWidth={3} />
    </motion.span>
  );
}

function Suite({ suite }: { suite: TestSuite }) {
  const failures = suite.tests.filter((t) => t.status === "fail");
  const running = suite.tests.some(
    (t) => t.status === "running" || t.status === "pending"
  );
  const [open, setOpen] = useState<boolean | null>(null);
  // Suites with failures open on their own once they finish; the person's
  // own toggle wins after that.
  const isOpen = open ?? (!running && failures.length > 0);
  const passed = suite.tests.filter((t) => t.status === "pass").length;
  let status: TestStatus = "pass";
  if (running) {
    status = "running";
  } else if (failures.length > 0) {
    status = "fail";
  }

  return (
    <motion.li
      animate={{ opacity: 1, height: "auto" }}
      className="list-none overflow-hidden"
      initial={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <button
        aria-expanded={isOpen}
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:hover:bg-white/[0.04]"
        onClick={() => setOpen(!isOpen)}
        type="button"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-3 shrink-0 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            isOpen && "rotate-90"
          )}
        />
        <SuiteIcon status={status} />
        <span
          className="min-w-0 truncate font-mono text-[12px] text-zinc-800 dark:text-zinc-200"
          title={suite.name}
        >
          {suite.name}
        </span>
        <span className="ml-auto shrink-0 text-[11.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {failures.length > 0 ? (
            <span className="text-rose-600 dark:text-rose-400">
              {failures.length} of {suite.tests.length} failed
            </span>
          ) : (
            `${passed} / ${suite.tests.length}`
          )}
          {suite.duration === undefined ? null : (
            <span className="ml-2 font-mono text-[11px]">
              {suite.duration} ms
            </span>
          )}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.ul
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
          >
            {suite.tests.map((test) => (
              <Test key={test.name} test={test} />
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </motion.li>
  );
}

function Test({ test }: { test: TestCase }) {
  const mark = {
    pass: "text-emerald-500 dark:text-emerald-400",
    fail: "text-rose-500",
    skip: "text-zinc-300 dark:text-zinc-600",
    running: "text-zinc-500 dark:text-zinc-400",
    pending: "text-zinc-300 dark:text-zinc-600",
  }[test.status];
  const Icon = {
    pass: Check,
    fail: X,
    skip: Minus,
    running: Minus,
    pending: Minus,
  }[test.status];
  return (
    <li className="list-none pl-[34px]">
      <div className="flex h-7 items-center gap-2 pr-2 text-[12.5px]">
        <Icon
          aria-hidden="true"
          className={cn("size-3 shrink-0", mark)}
          strokeWidth={2.5}
        />
        <span
          className={cn(
            "min-w-0 truncate",
            test.status === "fail"
              ? "text-zinc-900 dark:text-zinc-100"
              : "text-zinc-500 dark:text-zinc-400",
            test.status === "skip" &&
              "line-through decoration-zinc-300 dark:decoration-zinc-600"
          )}
          title={test.name}
        >
          {test.name}
        </span>
      </div>
      {test.status === "fail" && test.error ? (
        <Diff error={test.error} />
      ) : null}
    </li>
  );
}

/** The assertion, then what it expected against what it got. */
function Diff({ error }: { error: NonNullable<TestCase["error"]> }) {
  return (
    <div className="mr-2 mb-2 ml-5 overflow-hidden rounded-xl bg-zinc-50 font-mono text-[11.5px] leading-[19px] ring-1 ring-black/[0.04] dark:bg-zinc-950 dark:ring-white/[0.05]">
      <p className="break-words px-3 pt-2 pb-1.5 text-zinc-600 dark:text-zinc-300">
        {error.message}
      </p>
      {error.expected === undefined ? null : (
        <p className="flex gap-3 bg-gradient-to-r from-emerald-500/[0.12] to-transparent px-3 dark:from-emerald-400/[0.14]">
          <span className="w-20 shrink-0 text-emerald-700 dark:text-emerald-400">
            + Expected
          </span>
          <span className="min-w-0 whitespace-pre-wrap text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-100">
            {error.expected}
          </span>
        </p>
      )}
      {error.received === undefined ? null : (
        <p className="mb-2 flex gap-3 bg-gradient-to-r from-rose-500/[0.12] to-transparent px-3 dark:from-rose-400/[0.14]">
          <span className="w-20 shrink-0 text-rose-700 dark:text-rose-400">
            − Received
          </span>
          <span className="min-w-0 whitespace-pre-wrap text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-100">
            {error.received}
          </span>
        </p>
      )}
    </div>
  );
}
