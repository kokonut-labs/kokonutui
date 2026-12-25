"use client";

import { RotateCw } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * One by one: what is known shows at once, only the unknown part is a bone.
 * Each row loads on its own, says so when it is slow, and offers a retry in
 * its own place when it fails. When the last answer is in, rows sort by price.
 */

type RowState = "loading" | "slow" | "ready" | "failed";

interface Fare {
  id: string;
  airline: string;
  code: string;
  tint: string;
  depart: string;
  arrive: string;
  length: string;
  stops: string;
  price: number;
  /** ms this airline takes to answer. */
  ms: number;
  /** Fails the first time it is asked. */
  flaky?: boolean;
}

const FARES: Fare[] = [
  {
    id: "norda",
    airline: "Norda",
    code: "NR",
    tint: "bg-[#1F4B3F] text-[#CFEBDD]",
    depart: "07:40",
    arrive: "14:05",
    length: "13 h 25",
    stops: "Direct",
    price: 742,
    ms: 1500,
  },
  {
    id: "lumen",
    airline: "Lumen Air",
    code: "LU",
    tint: "bg-[#F4532E] text-white",
    depart: "10:15",
    arrive: "19:50",
    length: "16 h 35",
    stops: "1 stop, Helsinki",
    price: 518,
    ms: 2500,
  },
  {
    id: "sierra",
    airline: "Air Sierra",
    code: "SI",
    tint: "bg-[#C9D8F5] text-[#1C2F5C]",
    depart: "13:20",
    arrive: "20:10",
    length: "13 h 50",
    stops: "Direct",
    price: 689,
    ms: 5600,
  },
  {
    id: "pacifica",
    airline: "Pacifica",
    code: "PC",
    tint: "bg-[#2B2A4C] text-[#D9D6FF]",
    depart: "21:55",
    arrive: "06:30",
    length: "15 h 35",
    stops: "1 stop, Doha",
    price: 561,
    ms: 3400,
    flaky: true,
  },
];

const SLOW_MS = 4000;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

export function SkeletonRowsDemo() {
  const [states, setStates] = useState<Record<string, RowState>>({});
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  const ask = (fare: Fare, retry: boolean) => {
    const at = (ms: number, state: RowState) => {
      timers.current.push(
        window.setTimeout(
          () => setStates((all) => ({ ...all, [fare.id]: state })),
          ms
        )
      );
    };
    const ms = retry ? 1300 : fare.ms;
    if (ms > SLOW_MS) {
      at(SLOW_MS, "slow");
    }
    at(ms, fare.flaky && !retry ? "failed" : "ready");
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new search starts when `run` changes.
  useEffect(() => {
    setStates({});
    for (const fare of FARES) {
      ask(fare, false);
    }
    const pending = timers.current;
    return () => {
      for (const id of pending) {
        window.clearTimeout(id);
      }
      timers.current = [];
    };
  }, [run]);

  const stateOf = (id: string) => states[id] ?? "loading";
  const answered = FARES.filter((f) =>
    ["ready", "failed"].includes(stateOf(f.id))
  ).length;
  const ready = FARES.filter((f) => stateOf(f.id) === "ready");
  const settled = answered === FARES.length;
  const best = ready.length
    ? Math.min(...ready.map((f) => f.price))
    : Number.POSITIVE_INFINITY;
  // Rows hold still while answers come in, then sort once.
  const rows = settled
    ? [...FARES].sort(
        (a, b) =>
          Number(stateOf(a.id) === "failed") -
            Number(stateOf(b.id) === "failed") || a.price - b.price
      )
    : FARES;

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-busy={!settled}
        className="w-full max-w-[480px] rounded-[26px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]"
      >
        <header className="flex items-start justify-between gap-3 px-3.5 pt-3 pb-3">
          <div>
            <h3 className="font-semibold text-[16px] leading-6 tracking-[-0.01em]">
              Paris to Seoul
            </h3>
            <p
              aria-live="polite"
              className="text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400"
            >
              {settled
                ? `${ready.length} fares, cheapest first`
                : `Asking airlines, ${answered} of ${FARES.length} answered`}
            </p>
          </div>
          <button
            aria-label="Search again"
            className="flex size-9 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            onClick={() => setRun((n) => n + 1)}
            type="button"
          >
            <RotateCw aria-hidden="true" className="size-4" />
          </button>
        </header>
        <ul className="flex flex-col gap-1">
          {rows.map((fare, i) => (
            <FareRow
              best={settled && fare.price === best}
              fare={fare}
              index={i}
              key={`${run}-${fare.id}`}
              onRetry={() => {
                setStates((all) => ({ ...all, [fare.id]: "loading" }));
                ask(fare, true);
              }}
              state={stateOf(fare.id)}
            />
          ))}
        </ul>
      </section>
    </MotionConfig>
  );
}

function FareRow({
  fare,
  state,
  best,
  index,
  onRetry,
}: {
  fare: Fare;
  state: RowState;
  best: boolean;
  index: number;
  onRetry: () => void;
}) {
  const ready = state === "ready";
  const failed = state === "failed";
  let note = `${fare.length} · ${fare.stops}`;
  if (failed) {
    note = "No answer yet";
  } else if (state === "slow") {
    note = "Still waiting for a price";
  }
  return (
    <motion.li
      className={cn(
        "flex h-[72px] items-center gap-3 rounded-[18px] px-3.5 transition-colors duration-300",
        best && "bg-emerald-50 dark:bg-emerald-400/10"
      )}
      layout="position"
      transition={{ layout: { duration: 0.45, ease: EASE_IN_OUT } }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl font-semibold text-[13px] tracking-wide",
          fare.tint
        )}
      >
        {fare.code}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 text-[14.5px] leading-5">
          <span className="truncate font-medium">{fare.airline}</span>
          {!failed && (
            <Bone className="tabular-nums" delay={index * 0.08} show={ready}>
              <span className="text-zinc-500 dark:text-zinc-400">
                {fare.depart} to {fare.arrive}
              </span>
            </Bone>
          )}
        </p>
        <div className="mt-0.5 text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
          {state === "slow" || failed ? (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "block truncate",
                failed && "text-rose-600 dark:text-rose-400"
              )}
              initial={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {note}
            </motion.span>
          ) : (
            <Bone delay={index * 0.08 + 0.1} show={ready}>
              <span className="block truncate">{note}</span>
            </Bone>
          )}
        </div>
      </div>
      {failed ? (
        <motion.button
          animate={{ opacity: 1 }}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 font-medium text-[13px] outline-hidden transition-colors duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:bg-zinc-800 dark:hover:bg-zinc-700"
          initial={{ opacity: 0 }}
          onClick={onRetry}
          transition={{ duration: 0.2 }}
          type="button"
        >
          Ask again
        </motion.button>
      ) : (
        <div className="shrink-0 text-right">
          <div className="font-semibold text-[17px] tabular-nums leading-6 tracking-[-0.01em]">
            <Bone delay={index * 0.08 + 0.2} show={ready}>
              ${fare.price}
            </Bone>
          </div>
          <AnimatePresence initial={false}>
            {best && (
              <motion.p
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden font-medium text-[12.5px] text-emerald-700 leading-4 dark:text-emerald-400"
                exit={{ height: 0, opacity: 0 }}
                initial={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.25, ease: EASE_OUT }}
              >
                Cheapest
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.li>
  );
}

/** A bone the exact size of the value it stands for, wiped off when it lands. */
function Bone({
  show,
  delay = 0,
  className,
  children,
}: {
  show: boolean;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn("relative inline-block max-w-full align-top", className)}
    >
      <motion.span
        animate={{
          clipPath: show ? "inset(0% 0% 0% 0%)" : "inset(0% 100% 0% 0%)",
        }}
        aria-hidden={!show}
        className="block"
        initial={false}
        transition={{ duration: show ? 0.45 : 0, ease: EASE_IN_OUT }}
      >
        {children}
      </motion.span>
      <motion.span
        animate={{
          clipPath: show ? "inset(0% 0% 0% 100%)" : "inset(0% 0% 0% 0%)",
        }}
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-[62%] -translate-y-1/2 overflow-hidden rounded-[5px] bg-zinc-200 dark:bg-zinc-700/80"
        initial={false}
        transition={{ duration: show ? 0.45 : 0, ease: EASE_IN_OUT }}
      >
        <motion.span
          animate={{ opacity: [0, 0.7, 0] }}
          className="absolute inset-0 bg-white motion-reduce:hidden dark:bg-zinc-600"
          transition={{
            duration: 1.5,
            delay,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      </motion.span>
    </span>
  );
}
