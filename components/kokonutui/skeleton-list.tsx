"use client";

/**
 * @author: @kokonutui
 * @description: Skeleton List
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCw } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * One by one: what is known shows at once, only the unknown part is a bone.
 * Each row loads on its own, says so when it is slow, and offers a retry in
 * its own place when it fails. When the last answer is in, rows sort by price.
 */

type RowState = "loading" | "slow" | "ready" | "failed";

/** What you know before asking: shown at once. */
export interface Airline {
  id: string;
  name: string;
  code: string;
  /** Classes for the square with the code. */
  tint: string;
}

/** What you have to wait for: a bone until it lands. */
export interface Quote {
  depart: string;
  arrive: string;
  length: string;
  stops: string;
  price: number;
}

export interface SkeletonListProps extends ComponentProps<"section"> {
  heading?: string;
  airlines?: Airline[];
  /**
   * Fetches one row. Throw to show the retry button. `attempt` starts at 1
   * and goes up each time that row is asked again.
   */
  loadQuote?: (airline: Airline, attempt: number) => Promise<Quote>;
}

interface Row {
  state: RowState;
  quote?: Quote;
}

const AIRLINES: Airline[] = [
  {
    id: "norda",
    name: "Norda",
    code: "NR",
    tint: "bg-[#1F4B3F] text-[#CFEBDD]",
  },
  {
    id: "lumen",
    name: "Lumen Air",
    code: "LU",
    tint: "bg-[#F4532E] text-white",
  },
  {
    id: "sierra",
    name: "Air Sierra",
    code: "SI",
    tint: "bg-[#C9D8F5] text-[#1C2F5C]",
  },
  {
    id: "pacifica",
    name: "Pacifica",
    code: "PC",
    tint: "bg-[#2B2A4C] text-[#D9D6FF]",
  },
];

const quote = (
  depart: string,
  arrive: string,
  length: string,
  stops: string,
  price: number
): Quote => ({ depart, arrive, length, stops, price });

/** Demo answers: ms to wait, then the quote. */
const ANSWERS: Record<string, [number, Quote]> = {
  norda: [1500, quote("07:40", "14:05", "13 h 25", "Direct", 742)],
  lumen: [2500, quote("10:15", "19:50", "16 h 35", "1 stop, Helsinki", 518)],
  sierra: [5600, quote("13:20", "20:10", "13 h 50", "Direct", 689)],
  pacifica: [3400, quote("21:55", "06:30", "15 h 35", "1 stop, Doha", 561)],
};

/** Demo loader. Pacifica fails the first time it is asked. */
const demoQuote: NonNullable<SkeletonListProps["loadQuote"]> = async (
  airline,
  attempt
) => {
  const [ms, answer] = ANSWERS[airline.id] ?? ANSWERS.norda;
  await new Promise((done) => {
    window.setTimeout(done, attempt > 1 ? 1300 : ms);
  });
  if (airline.id === "pacifica" && attempt === 1) {
    throw new Error("No answer");
  }
  return answer;
};

/** Stand-ins that give each bone the usual width of its value. */
const USUAL = [
  quote("00:00", "00:00", "00 h 00", "Direct", 700),
  quote("00:00", "00:00", "00 h 00", "1 stop, London", 700),
];

const SLOW_MS = 4000;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

export default function SkeletonList({
  heading = "Paris to Seoul",
  airlines = AIRLINES,
  loadQuote = demoQuote,
  className,
  ...props
}: SkeletonListProps) {
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [run, setRun] = useState(0);
  const attempts = useRef<Record<string, number>>({});
  /** Bumped by each new search, so late answers to an old one are dropped. */
  const search = useRef(0);

  const ask = useCallback(
    async (airline: Airline) => {
      const { id } = airline;
      const mine = search.current;
      const put = (row: Row) => {
        if (search.current === mine) {
          setRows((all) => ({ ...all, [id]: row }));
        }
      };
      attempts.current[id] = (attempts.current[id] ?? 0) + 1;
      put({ state: "loading" });
      const slow = window.setTimeout(() => put({ state: "slow" }), SLOW_MS);
      try {
        const answer = await loadQuote(airline, attempts.current[id]);
        put({ state: "ready", quote: answer });
      } catch {
        put({ state: "failed" });
      } finally {
        window.clearTimeout(slow);
      }
    },
    [loadQuote]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new search starts when `run` changes.
  useEffect(() => {
    attempts.current = {};
    setRows({});
    for (const airline of airlines) {
      ask(airline);
    }
    return () => {
      search.current += 1;
    };
  }, [run, airlines, ask]);

  const stateOf = (id: string) => rows[id]?.state ?? "loading";
  const priceOf = (id: string) =>
    rows[id]?.quote?.price ?? Number.POSITIVE_INFINITY;
  const ready = airlines.filter((a) => stateOf(a.id) === "ready");
  const answered =
    ready.length + airlines.filter((a) => stateOf(a.id) === "failed").length;
  const settled = answered === airlines.length;
  const best = Math.min(...ready.map((a) => priceOf(a.id)));
  // Rows hold still while answers come in, then sort once. Failed ones go last.
  const sorted = settled
    ? [...airlines].sort((a, b) =>
        priceOf(a.id) === priceOf(b.id) ? 0 : priceOf(a.id) - priceOf(b.id)
      )
    : airlines;

  return (
    <MotionConfig reducedMotion="user">
      <section
        {...props}
        aria-busy={!settled}
        className={cn(
          "w-full max-w-[480px] rounded-[26px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <header className="flex items-start justify-between gap-3 px-3.5 pt-3 pb-3">
          <div>
            <h3 className="font-semibold text-[16px] leading-6 tracking-[-0.01em]">
              {heading}
            </h3>
            <p
              aria-live="polite"
              className="text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400"
            >
              {settled
                ? `${ready.length} fares, cheapest first`
                : `Asking airlines, ${answered} of ${airlines.length} answered`}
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
          {sorted.map((airline, i) => (
            <FareRow
              airline={airline}
              best={settled && ready.length > 0 && priceOf(airline.id) === best}
              index={i}
              key={`${run}-${airline.id}`}
              onRetry={() => ask(airline)}
              quote={rows[airline.id]?.quote}
              state={stateOf(airline.id)}
            />
          ))}
        </ul>
      </section>
    </MotionConfig>
  );
}

function FareRow({
  airline,
  quote: landed,
  state,
  best,
  index,
  onRetry,
}: {
  airline: Airline;
  quote?: Quote;
  state: RowState;
  best: boolean;
  index: number;
  onRetry: () => void;
}) {
  const ready = state === "ready";
  const fare = landed ?? USUAL[index % USUAL.length];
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
        "flex h-[72px] items-center gap-3 rounded-[18px] px-3.5 transition-colors duration-300 max-sm:gap-2.5",
        best && "bg-emerald-50 dark:bg-emerald-400/10"
      )}
      layout="position"
      transition={{ layout: { duration: 0.45, ease: EASE_IN_OUT } }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl font-semibold text-[13px] tracking-wide",
          airline.tint
        )}
      >
        {airline.code}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 text-[14.5px] leading-5 max-sm:gap-1.5">
          <span className="truncate font-medium">{airline.name}</span>
          {!failed && (
            <Bone className="tabular-nums" delay={index * 0.08} show={ready}>
              <span className="whitespace-nowrap text-zinc-500 max-sm:text-[13px] dark:text-zinc-400">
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
