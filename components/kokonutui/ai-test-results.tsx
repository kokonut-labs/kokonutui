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

import { Check, ChevronRight, Minus, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useState } from "react";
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

export interface AITestResultsProps {
  /** The suites, in the order they ran. A demo run plays when omitted. */
  suites?: TestSuite[];
  /** The command that ran them, shown in the header. */
  command?: string;
  className?: string;
}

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
  return DEMO_SUITES.flatMap<TestSuite>((suite) => {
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
}

const count = (suites: TestSuite[], status: TestStatus) =>
  suites.reduce(
    (n, s) => n + s.tests.filter((t) => t.status === status).length,
    0
  );

export default function AITestResults({
  suites: suitesProp,
  command = "bun test",
  className,
}: AITestResultsProps) {
  const isDemo = suitesProp === undefined;
  const demo = useDemo(isDemo);
  const suites = suitesProp ?? demo;
  const all = suites.flatMap((s) => s.tests);
  const passed = count(suites, "pass");
  const failed = count(suites, "fail");
  const skipped = count(suites, "skip");
  const running = all.some(
    (t) => t.status === "running" || t.status === "pending"
  );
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
        className={cn(
          "w-full max-w-lg rounded-[22px] bg-black/[0.04] p-1 dark:bg-white/[0.04]",
          className
        )}
        data-state={state}
      >
        <div className="overflow-hidden rounded-[18px] bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10">
          <div className="flex h-11 items-center gap-2.5 px-3.5">
            <SuiteIcon status={headerStatus} />
            <code className="shrink-0 whitespace-nowrap font-mono text-[12.5px] text-zinc-900 dark:text-zinc-100">
              {command}
            </code>
            <span className="ml-auto flex items-center gap-2.5 whitespace-nowrap text-[12px] tabular-nums">
              <span className="text-emerald-600 dark:text-emerald-400">
                {passed} passed
              </span>
              {failed > 0 ? (
                <span className="text-rose-600 dark:text-rose-400">
                  {failed} failed
                </span>
              ) : null}
              {skipped > 0 ? (
                <span className="hidden text-zinc-400 sm:inline dark:text-zinc-500">
                  {skipped} skipped
                </span>
              ) : null}
              {running || ms === 0 ? null : (
                <span className="hidden font-mono text-[11px] text-zinc-400 sm:inline dark:text-zinc-500">
                  {(ms / 1000).toFixed(2)}s
                </span>
              )}
            </span>
          </div>

          <Ticks slots={slots} tests={all} />

          <ul className="border-zinc-100 border-t px-1.5 py-1.5 dark:border-zinc-800">
            <AnimatePresence initial={false}>
              {suites.map((suite) => (
                <Suite key={suite.id} suite={suite} />
              ))}
            </AnimatePresence>
          </ul>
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

/** One tick per test, filling in as each one finishes. */
function Ticks({ tests, slots }: { tests: TestCase[]; slots: number }) {
  return (
    <div aria-hidden="true" className="flex h-5 gap-[2px] px-3.5 pb-2">
      {Array.from({ length: Math.max(slots, tests.length) }, (_, i) => {
        const status = tests[i]?.status ?? "pending";
        return (
          <span
            className="relative h-full flex-1 overflow-hidden rounded-[2px] bg-zinc-100 dark:bg-zinc-800"
            // biome-ignore lint/suspicious/noArrayIndexKey: one tick per test slot
            key={i}
          >
            <span
              className={cn(
                "absolute inset-0 origin-bottom transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
                status === "pass" && "bg-emerald-500 dark:bg-emerald-400",
                status === "fail" && "bg-rose-500 dark:bg-rose-400",
                status === "skip" && "bg-zinc-300 dark:bg-zinc-600",
                status === "running" && "bg-zinc-400 dark:bg-zinc-500",
                status === "pending" || status === "running"
                  ? "scale-y-[0.35]"
                  : "scale-y-100",
                status === "pending" && "opacity-0"
              )}
            />
          </span>
        );
      })}
    </div>
  );
}

function SuiteIcon({ status }: { status: TestStatus }) {
  if (status === "running" || status === "pending") {
    return (
      <motion.svg
        animate={{ rotate: 360 }}
        aria-hidden="true"
        className="size-4 shrink-0 text-zinc-900 dark:text-zinc-100"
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
        "bg-emerald-500 text-white dark:bg-emerald-400 dark:text-zinc-950",
    },
    fail: { Icon: X, className: "bg-rose-500 text-white" },
    skip: { Icon: Minus, className: "bg-zinc-300 text-white dark:bg-zinc-600" },
  } as const;
  const { Icon, className } = map[status];
  return (
    <motion.span
      animate={{ opacity: 1, transform: "scale(1)" }}
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full",
        className
      )}
      initial={{ opacity: 0, transform: "scale(0.85)" }}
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
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:hover:bg-zinc-800/60"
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
        <span className="min-w-0 truncate font-mono text-[12px] text-zinc-800 dark:text-zinc-200">
          {suite.name}
        </span>
        <span className="ml-auto shrink-0 text-[11.5px] text-zinc-400 tabular-nums dark:text-zinc-500">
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
    running: "text-zinc-400",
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
    <div className="mr-2 mb-2 ml-5 overflow-hidden rounded-xl bg-zinc-50 font-mono text-[11.5px] leading-[19px] dark:bg-zinc-950">
      <p className="px-3 pt-2 pb-1.5 text-zinc-600 dark:text-zinc-300">
        {error.message}
      </p>
      {error.expected === undefined ? null : (
        <p className="flex gap-3 border-emerald-500 border-l-2 bg-emerald-50/70 px-2.5 dark:bg-emerald-950/40">
          <span className="w-16 shrink-0 text-emerald-700 dark:text-emerald-400">
            Expected
          </span>
          <span className="text-zinc-900 dark:text-zinc-100">
            {error.expected}
          </span>
        </p>
      )}
      {error.received === undefined ? null : (
        <p className="mb-2 flex gap-3 border-rose-500 border-l-2 bg-rose-50/70 px-2.5 dark:bg-rose-950/40">
          <span className="w-16 shrink-0 text-rose-700 dark:text-rose-400">
            Received
          </span>
          <span className="text-zinc-900 dark:text-zinc-100">
            {error.received}
          </span>
        </p>
      )}
    </div>
  );
}
