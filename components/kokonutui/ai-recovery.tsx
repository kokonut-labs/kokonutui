"use client";

/**
 * @author: @kokonutui
 * @description: AI Recovery
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCcw } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface RecoveryRoute {
  id: string;
  /** What it will do instead, in two or three words. */
  label: string;
  /** Shown while it does it. */
  doing: string;
  /** How it ended. */
  result: { title: string; detail: string };
}

export type RecoveryState = "trying" | "choosing" | "rerouting" | "done";

export interface AIRecoveryProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** What the agent was asked to do. */
  task?: string;
  /** The step that fails. */
  step?: string;
  /** What it was after, shown while the first way is still open. */
  goal?: string;
  /** Why it failed, in one plain line. */
  reason?: string;
  /** Two or three other ways. The agent takes the first by itself. */
  routes?: RecoveryRoute[];
  /** Where it stands. A demo runs when omitted. */
  state?: RecoveryState;
  /** The route it is on. */
  routeId?: string;
  /** How long the person has to pick another way, in ms. */
  waitMs?: number;
  /** Called when the person picks a way, or when the wait is over. */
  onRouteChange?: (id: string) => void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MOVE = [0.32, 0.72, 0, 1] as const;

const FAN = 84; // px between the failed step and the other ways
const ROW = 48; // px, the height of the other ways
const JOIN = 56; // px between the other ways and the result

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const DEMO_ROUTES: RecoveryRoute[] = [
  {
    id: "call",
    label: "Call them",
    doing: "Calling",
    result: {
      title: "Friday at 8:15, for four",
      detail: "Booked by phone. They held it under Rivera.",
    },
  },
  {
    id: "email",
    label: "Email them",
    doing: "Writing",
    result: {
      title: "Asked for Friday at 8",
      detail: "They answer emails before noon. I’ll tell you.",
    },
  },
  {
    id: "other",
    label: "Try next door",
    doing: "Booking",
    result: {
      title: "Cantina Rossa, at 8",
      detail: "Booked online for four, two doors down.",
    },
  },
];

const DEMO_MS = { trying: 1900, rerouting: 1900 };

/** Plays the whole detour: it fails, offers other ways, takes one. */
function useDemoRun(playing: boolean, first: string, waitMs: number) {
  const [state, setState] = useState<RecoveryState>("trying");
  const [routeId, setRouteId] = useState(first);

  useEffect(() => {
    if (!playing || state === "done") {
      return;
    }
    const next = {
      trying: "choosing",
      choosing: "rerouting",
      rerouting: "done",
    } as const;
    const wait = state === "choosing" ? waitMs : DEMO_MS[state];
    const id = setTimeout(() => setState(next[state]), wait);
    return () => clearTimeout(id);
  }, [playing, state, waitMs]);

  return {
    state,
    routeId,
    take: (id: string) => {
      setRouteId(id);
      setState("rerouting");
    },
    restart: () => {
      setRouteId(first);
      setState("trying");
    },
  };
}

/** An S from one point down to another, straight when they line up. */
const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const mid = (y1 + y2) / 2;
  return `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
};

export default function AIRecovery({
  task = "Book a table for four at Osteria Nove, Friday at 8",
  step = "Book it online",
  goal = "Table booked",
  reason = "Their booking page won’t load.",
  routes = DEMO_ROUTES,
  state: stateProp,
  routeId: routeIdProp,
  waitMs = 4200,
  onRouteChange,
  className,
  ...props
}: AIRecoveryProps) {
  const isDemo = stateProp === undefined;
  const map = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const inView = useInView(map, { amount: 0.5 });
  const demo = useDemoRun(isDemo && inView, routes[0].id, waitMs);
  const state = stateProp ?? demo.state;
  const routeId = routeIdProp ?? demo.routeId;
  const still = useReducedMotion();

  const failed = state !== "trying";
  const chosen = state === "rerouting" || state === "done";
  const done = state === "done";
  const route = routes.find((r) => r.id === routeId) ?? routes[0];

  useLayoutEffect(() => {
    const element = map.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    setWidth(element.clientWidth);
    return () => observer.disconnect();
  }, []);

  // The way it first meant to go, from the step down to the goal.
  const straight = `M${width / 2} 8V${FAN + ROW + JOIN - 6}`;
  const goOn = useRef<() => void>(undefined);
  useEffect(() => {
    goOn.current = () => onRouteChange?.(route.id);
  });

  // Nobody picked another way, so it takes its own.
  useEffect(() => {
    if (state !== "choosing" || isDemo) {
      return;
    }
    const id = setTimeout(() => goOn.current?.(), waitMs);
    return () => clearTimeout(id);
  }, [state, isDemo, waitMs]);

  const centreOf = (i: number) => ((i + 0.5) / routes.length) * width;
  const take = (id: string) => {
    demo.take(id);
    onRouteChange?.(id);
  };
  const draw = (on: boolean, duration: number, delay = 0) => ({
    animate: { pathLength: on ? 1 : 0, opacity: on ? 1 : 0 },
    initial: false as const,
    transition: {
      pathLength: {
        duration: on && !still ? duration : 0,
        delay: on && !still ? delay : 0,
        ease: MOVE,
      },
      opacity: { duration: 0.12, delay: on && !still ? delay : 0 },
    },
  });

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[540px] rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] sm:p-6 dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-state={state}
      {...props}
    >
      <p className="text-balance text-center font-medium text-[15px] text-zinc-950 dark:text-white">
        {task}
      </p>

      <div className="relative mt-5" ref={map}>
        <div className="flex flex-col items-center">
          <div
            className={cn(
              "relative z-10 flex h-11 items-center gap-2.5 rounded-full px-4 font-medium text-[14px] transition-[background-color,color] duration-300",
              failed
                ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
            )}
          >
            <Sign state={failed ? "failed" : "busy"} still={still} />
            {step}
          </div>
          <output className="mt-2 flex h-5 items-center text-[14px] text-zinc-600 dark:text-zinc-300">
            <motion.span
              animate={
                failed
                  ? { opacity: 1, y: 0, filter: "blur(0px)" }
                  : { opacity: 0, y: -4, filter: "blur(3px)" }
              }
              initial={false}
              transition={{ duration: failed ? 0.3 : 0, ease: EASE_OUT }}
            >
              {failed ? reason : ""}
            </motion.span>
          </output>
        </div>

        <div className="relative" style={{ height: FAN }}>
          <Lines height={FAN} width={width}>
            <motion.path
              animate={{ opacity: failed ? 0 : 1 }}
              className="stroke-zinc-300 dark:stroke-zinc-700"
              d={straight}
              initial={false}
              strokeDasharray="1 7"
              strokeWidth={2}
              transition={{ duration: 0.2 }}
            />
            <motion.path
              animate={{
                pathLength: failed ? 0 : 0.42,
                opacity: failed ? 0 : 1,
              }}
              className={
                failed
                  ? "stroke-red-500"
                  : "stroke-zinc-900 dark:stroke-zinc-100"
              }
              d={straight}
              initial={{ pathLength: 0, opacity: 1 }}
              strokeLinecap="butt"
              strokeWidth={3}
              transition={{
                duration: failed || still ? 0.3 : 1.5,
                ease: EASE_OUT,
                opacity: { duration: 0.1, delay: failed ? 0.2 : 0 },
              }}
            />
            {routes.map((r, i) => (
              <motion.path
                className="stroke-zinc-300 dark:stroke-zinc-700"
                d={curve(width / 2, 8, centreOf(i), FAN - 2)}
                key={r.id}
                strokeWidth={1.5}
                {...draw(failed, 0.6, 0.25 + i * 0.06)}
              />
            ))}
            {routes.map((r, i) => (
              <motion.path
                className="stroke-emerald-700 dark:stroke-emerald-400"
                d={curve(width / 2, 8, centreOf(i), FAN - 2)}
                key={r.id}
                strokeWidth={3}
                {...draw(chosen && r.id === route.id, 0.42)}
              />
            ))}
          </Lines>
        </div>

        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${routes.length}, minmax(0, 1fr))`,
          }}
        >
          {routes.map((r, i) => (
            <motion.div
              animate={failed ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
              className="px-1 sm:px-1.5"
              inert={!failed}
              initial={false}
              key={r.id}
              transition={{
                duration: failed ? 0.3 : 0,
                delay: failed && !still ? 0.55 + i * 0.06 : 0,
                ease: EASE_OUT,
              }}
            >
              <Route
                active={r.id === route.id}
                onTake={() => take(r.id)}
                route={r}
                state={state}
                still={still}
                waitMs={waitMs}
              />
            </motion.div>
          ))}
        </div>

        <div className="relative" style={{ height: JOIN }}>
          <Lines height={JOIN} width={width}>
            {routes.map((r, i) => (
              <motion.path
                className="stroke-emerald-700 dark:stroke-emerald-400"
                d={curve(centreOf(i), 2, width / 2, JOIN - 2)}
                key={r.id}
                strokeWidth={3}
                {...draw(done && r.id === route.id, 0.42)}
              />
            ))}
          </Lines>
        </div>

        <Outcome
          done={done}
          goal={goal}
          onReplay={isDemo ? demo.restart : undefined}
          result={route.result}
          still={still}
        />
      </div>
    </div>
  );
}

/** The goal waits here, and the result takes its place. */
function Outcome({
  goal,
  result,
  done,
  still,
  onReplay,
}: {
  goal: string;
  result: RecoveryRoute["result"];
  done: boolean;
  still: boolean | null;
  onReplay?: () => void;
}) {
  return (
    <div className="relative h-[76px]">
      <motion.p
        animate={{ opacity: done ? 0 : 1 }}
        aria-hidden={done}
        className="absolute inset-0 flex items-center justify-center rounded-[20px] border border-zinc-300 border-dashed text-[14px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
        initial={false}
        transition={{ duration: 0.2 }}
      >
        {goal}
      </motion.p>
      <AnimatePresence>
        {done && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-0 flex items-center gap-3.5 rounded-[20px] bg-emerald-50 pr-3 pl-4 dark:bg-emerald-950/40"
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            initial={{ opacity: 0, y: -10 }}
            transition={{
              duration: 0.36,
              delay: still ? 0 : 0.36,
              ease: EASE_OUT,
            }}
          >
            <Sign state="done" still={still} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-[15px] text-zinc-950 dark:text-white">
                {result.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[13px] text-zinc-600 leading-snug dark:text-zinc-300">
                {result.detail}
              </p>
            </div>
            {onReplay && (
              <button
                aria-label="Play again"
                className={cn(
                  "relative flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
                  FOCUS
                )}
                onClick={onReplay}
                type="button"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Lines({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 overflow-visible"
      fill="none"
      height={height}
      strokeLinecap="round"
      width={width}
    >
      {width > 0 && children}
    </svg>
  );
}

/** One other way. The agent's own pick fills up while you can still change it. */
function Route({
  route,
  active,
  state,
  waitMs,
  still,
  onTake,
}: {
  route: RecoveryRoute;
  active: boolean;
  state: RecoveryState;
  waitMs: number;
  still: boolean | null;
  onTake: () => void;
}) {
  const choosing = state === "choosing";
  const taken = active && (state === "rerouting" || state === "done");
  const passedOver = !(active || choosing || state === "trying");
  const busy = taken && state === "rerouting";
  return (
    <button
      aria-disabled={!choosing}
      aria-pressed={taken}
      className={cn(
        "relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl px-2 text-center font-medium text-[14px] leading-tight transition-[background-color,color,box-shadow,opacity] duration-200",
        taken
          ? "bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950"
          : "bg-white text-zinc-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.15)]",
        choosing && "hover:bg-zinc-50 dark:hover:bg-zinc-800",
        passedOver && "opacity-45",
        FOCUS
      )}
      onClick={choosing ? onTake : undefined}
      type="button"
    >
      {active && choosing && (
        <motion.span
          animate={{ scaleX: 1 }}
          aria-hidden="true"
          className="absolute inset-0 origin-left bg-emerald-500/20 dark:bg-emerald-400/25"
          initial={{ scaleX: 0 }}
          transition={{
            duration: Math.max(0, waitMs - 700) / 1000,
            delay: 0.7,
            ease: "linear",
          }}
        />
      )}
      <span className="relative text-balance">
        {busy ? route.doing : route.label}
      </span>
      {busy && <Spinner className="hidden sm:block" still={still} />}
    </button>
  );
}

function Spinner({
  className,
  still,
}: {
  className?: string;
  still?: boolean | null;
}) {
  return (
    <motion.svg
      animate={still ? undefined : { rotate: 360 }}
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      fill="none"
      transition={{
        duration: 0.8,
        ease: "linear",
        repeat: Number.POSITIVE_INFINITY,
      }}
      viewBox="0 0 16 16"
    >
      <circle
        cx="8"
        cy="8"
        opacity="0.25"
        r="6"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8 2a6 6 0 0 1 6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </motion.svg>
  );
}

/** A spinner, a drawn cross or a drawn tick, all in the same place. */
function Sign({
  state,
  still,
}: {
  state: "busy" | "failed" | "done";
  still: boolean | null;
}) {
  if (state === "busy") {
    return <Spinner still={still} />;
  }
  const strokes =
    state === "failed"
      ? ["M4 4 12 12", "M12 4 4 12"]
      : ["M2.75 8.6 6.4 12.25 13.25 4.5"];
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0",
        state === "done" && "size-5 text-emerald-600 dark:text-emerald-400"
      )}
      fill="none"
      viewBox="0 0 16 16"
    >
      {strokes.map((d, i) => (
        <motion.path
          animate={{ pathLength: 1 }}
          d={d}
          initial={{ pathLength: still ? 1 : 0 }}
          key={d}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          transition={{
            duration: 0.24,
            delay: state === "done" ? 0.5 : i * 0.1,
            ease: EASE_OUT,
          }}
        />
      ))}
    </svg>
  );
}
