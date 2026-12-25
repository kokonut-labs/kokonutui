"use client";

/**
 * @author: @kokonutui
 * @description: Interactive Walkthrough
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Plus } from "lucide-react";
import {
  AnimatePresence,
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Show, then do: a second cursor shows the move, then waits for you to make
 * it. There is no Next button. Doing the thing is what moves the tour on, so
 * people finish it having already used the product.
 */

export interface WalkthroughStep {
  /** CSS selector of the control to use. */
  target: string;
  say: string;
}

export interface InteractiveWalkthroughProps extends ComponentProps<"div"> {
  steps?: WalkthroughStep[];
  /**
   * The step people are on. Raise it when they have done it. The cursor
   * leaves once it is past the last one.
   */
  step?: number;
}

const STEPS: WalkthroughStep[] = [
  { target: "[data-guide=add]", say: "Press the plus to add a habit" },
  { target: "[data-guide=name]", say: "Name it, then press Enter" },
  { target: "[data-guide=today]", say: "Done it today? Tick it off" },
];

const GLIDE = [0.45, 0, 0.15, 1] as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const IDLE_MS = 3600;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const TODAY = 4;

interface Habit {
  id: number;
  name: string;
  tint: string;
  done: boolean[];
}

const HABITS: Habit[] = [
  {
    id: 1,
    name: "Read",
    tint: "bg-[#2F6BFF]",
    done: [true, true, false, true, true, false, false],
  },
  {
    id: 2,
    name: "Stretch",
    tint: "bg-[#0E9F6E]",
    done: [true, false, true, true, false, false, false],
  },
];

/** Wrap your page and move `step` on. With no children, it shows a demo. */
export default function InteractiveWalkthrough({
  steps = STEPS,
  step = 0,
  children,
  className,
  ref,
  ...props
}: InteractiveWalkthroughProps) {
  const root = useRef<HTMLDivElement>(null);
  if (children === undefined) {
    return <HabitDemo className={className} ref={ref} {...props} />;
  }
  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn("relative", className)}
        ref={(el) => {
          root.current = el;
          if (typeof ref === "function") {
            ref(el);
          } else if (ref) {
            ref.current = el;
          }
        }}
      >
        {children}
        <Guide root={root} step={steps[step] ?? null} />
      </div>
    </MotionConfig>
  );
}

function HabitDemo({ className, ...props }: ComponentProps<"div">) {
  const [habits, setHabits] = useState(HABITS);
  const [naming, setNaming] = useState(false);
  const [step, setStep] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const running = step < STEPS.length;

  useEffect(() => {
    if (naming) {
      input.current?.focus({ preventScroll: true });
    }
  }, [naming]);

  const start = () => {
    setNaming(true);
    setStep((s) => (s === 0 ? 1 : s));
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    const name = input.current?.value.trim();
    if (!name) {
      return;
    }
    setHabits((all) => [
      ...all,
      {
        id: Date.now(),
        name,
        tint: "bg-[#D6409F]",
        done: DAYS.map(() => false),
      },
    ]);
    setNaming(false);
    setStep((s) => (s === 1 ? 2 : s));
    add.current?.focus({ preventScroll: true });
  };
  const toggle = (id: number, day: number) => {
    setHabits((all) =>
      all.map((h) =>
        h.id === id
          ? { ...h, done: h.done.map((d, i) => (i === day ? !d : d)) }
          : h
      )
    );
    if (step === 2 && day === TODAY && id === habits.at(-1)?.id) {
      setStep(3);
    }
  };
  const restart = () => {
    setHabits(HABITS);
    setNaming(false);
    setStep(0);
  };

  return (
    <InteractiveWalkthrough
      {...props}
      className={cn("w-full max-w-[460px]", className)}
      step={step}
    >
      <section className="rounded-[26px] bg-white p-5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[18px] tracking-[-0.015em]">
            This week
          </h3>
          <button
            aria-label="Add a habit"
            className="relative flex size-10 items-center justify-center rounded-full bg-zinc-900 text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
            data-guide="add"
            onClick={start}
            ref={add}
            type="button"
          >
            <Plus aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
        <div className="mt-4 flex justify-end gap-1 pr-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
          {DAYS.map((d, i) => (
            <span
              className={cn(
                "w-7 text-center max-sm:w-6",
                i === TODAY && "font-semibold text-zinc-900 dark:text-zinc-50"
              )}
              // biome-ignore lint/suspicious/noArrayIndexKey: weekdays never reorder.
              key={i}
            >
              {d}
            </span>
          ))}
        </div>
        <ul className="min-h-[212px]">
          <AnimatePresence initial={false}>
            {habits.map((habit, row) => (
              <motion.li
                animate={{ opacity: 1, height: 52 }}
                className="flex items-center gap-3 border-zinc-100 border-b dark:border-zinc-800"
                exit={{ opacity: 0, height: 0 }}
                initial={{ opacity: 0, height: 52 }}
                key={habit.id}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                <span className="min-w-0 flex-1 truncate text-[14.5px]">
                  {habit.name}
                </span>
                <span className="flex shrink-0 gap-1">
                  {habit.done.map((on, day) => (
                    <button
                      aria-label={`${habit.name}, day ${day + 1}`}
                      aria-pressed={on}
                      className={cn(
                        "relative flex size-7 items-center justify-center rounded-[9px] text-white outline-hidden transition-colors duration-200 after:absolute after:-inset-x-0.5 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-zinc-400 max-sm:size-6",
                        on
                          ? habit.tint
                          : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700",
                        day > TODAY && "opacity-50"
                      )}
                      data-guide={
                        day === TODAY && row === habits.length - 1 && row > 1
                          ? "today"
                          : undefined
                      }
                      disabled={day > TODAY}
                      // biome-ignore lint/suspicious/noArrayIndexKey: weekdays never reorder.
                      key={day}
                      onClick={() => toggle(habit.id, day)}
                      type="button"
                    >
                      <motion.svg
                        aria-hidden="true"
                        className="size-3.5"
                        fill="none"
                        viewBox="0 0 14 14"
                      >
                        <motion.path
                          animate={{
                            pathLength: on ? 1 : 0,
                            opacity: on ? 1 : 0,
                          }}
                          d="M2.5 7.4 5.6 10.4 11.500 3.800"
                          initial={false}
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.2}
                          transition={{ duration: 0.25, ease: EASE_OUT }}
                        />
                      </motion.svg>
                    </button>
                  ))}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
          {naming && (
            <li>
              <form
                className="flex h-[52px] items-center gap-2"
                onSubmit={save}
              >
                <input
                  aria-label="Habit name"
                  autoComplete="off"
                  className="h-10 min-w-0 flex-1 rounded-xl bg-zinc-100 px-3 text-[16px] outline-hidden placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400/60 sm:text-[14.5px] dark:bg-zinc-800 dark:placeholder:text-zinc-400"
                  data-guide="name"
                  maxLength={40}
                  placeholder="Drink water"
                  ref={input}
                />
                <button
                  className="h-10 rounded-xl px-3 font-medium text-[14px] outline-hidden transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:hover:bg-zinc-800"
                  type="submit"
                >
                  Save
                </button>
              </form>
            </li>
          )}
        </ul>
        <div className="mt-4 flex h-9 items-center justify-between text-[13.5px]">
          <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <span aria-hidden="true" className="flex gap-1">
              {STEPS.map((s, i) => (
                <span
                  className={cn(
                    "flex size-[18px] items-center justify-center rounded-full transition-colors duration-300",
                    i < step
                      ? "bg-[#6D3BFF] text-white"
                      : "bg-zinc-200 text-transparent dark:bg-zinc-700"
                  )}
                  key={s.target}
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              ))}
            </span>
            <span aria-live="polite">
              {running ? `${step} of 3 learned` : "All 3 learned"}
            </span>
          </span>
          <button
            className="h-9 rounded-full px-3 text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            onClick={running ? () => setStep(STEPS.length) : restart}
            type="button"
          >
            {running ? "Skip" : "Play again"}
          </button>
        </div>
      </section>
    </InteractiveWalkthrough>
  );
}

/** The second cursor: glides over, presses, steps back, and asks again. */
function Guide({
  root,
  step,
}: {
  root: RefObject<HTMLDivElement | null>;
  step: WalkthroughStep | null;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [press, setPress] = useState(0);
  const [spot, setSpot] = useState({ x: 0, y: 0 });
  const [flip, setFlip] = useState(false);
  const still = useReducedMotion();
  const shown = useRef(false);

  const aim = useCallback(() => {
    const base = root.current?.getBoundingClientRect();
    const el = step && root.current?.querySelector(step.target);
    if (!(base && el)) {
      return null;
    }
    const at = el.getBoundingClientRect();
    // On a wide control, point at its first third rather than its middle.
    const across = at.width > 120 ? 0.32 : 0.5;
    return {
      x: at.left - base.left + at.width * across,
      y: at.top - base.top + at.height * 0.55,
      w: base.width,
    };
  }, [root, step]);

  useEffect(() => {
    if (!step) {
      return;
    }
    let live = true;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((done) => {
        timers.push(window.setTimeout(done, ms));
      });
    /** Glides over, presses, then steps aside so the control is yours. */
    const show = async (to: { x: number; y: number }, away: number) => {
      const glide = { duration: still ? 0 : 0.75, ease: GLIDE };
      await Promise.all([animate(x, to.x, glide), animate(y, to.y, glide)]);
      if (!live) {
        return;
      }
      setSpot(to);
      setPress((n) => n + 1);
      await wait(520);
      if (!live) {
        return;
      }
      const back = { duration: still ? 0 : 0.5, ease: GLIDE };
      await Promise.all([
        animate(x, to.x + away, back),
        animate(y, to.y + 30, back),
      ]);
    };
    const run = async () => {
      await wait(shown.current ? 260 : 700);
      let to = live ? aim() : null;
      if (!to) {
        return;
      }
      const right = to.x > to.w * 0.5;
      const away = right ? -34 : 30;
      if (!shown.current) {
        x.set(to.x + away * 3);
        y.set(to.y + 120);
        shown.current = true;
      }
      setFlip(right);
      while (live && to) {
        await show(to, away);
        await wait(IDLE_MS);
        to = aim();
      }
    };
    run();
    return () => {
      live = false;
      for (const id of timers) {
        window.clearTimeout(id);
      }
      x.stop();
      y.stop();
    };
  }, [aim, step, still, x, y]);

  useEffect(() => {
    if (!step) {
      shown.current = false;
    }
  }, [step]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <AnimatePresence>
        {step && press > 0 && (
          <motion.span
            animate={{ scale: 1.9, opacity: 0 }}
            aria-hidden="true"
            className="absolute -mt-5 -ml-5 size-10 rounded-full border-2 border-[#6D3BFF] motion-reduce:hidden"
            initial={{ scale: 0.4, opacity: 0.9 }}
            key={press}
            style={{ left: spot.x, top: spot.y }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {step && (
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute top-0 left-0"
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            initial={{ opacity: 0 }}
            key="cursor"
            style={{ x, y }}
            transition={{ duration: 0.3, delay: 0.7 }}
          >
            <motion.svg
              animate={{ scale: press ? [1, 0.82, 1] : 1 }}
              aria-hidden="true"
              className="block size-[22px] origin-top-left drop-shadow-[0_2px_4px_rgb(0_0_0/0.25)]"
              key={`arrow-${press}`}
              transition={{ duration: 0.28 }}
              viewBox="0 0 22 22"
            >
              <path
                d="M2.2 2.2 19.500 8.700 11.800 11.800 8.700 19.500Z"
                fill="#6D3BFF"
                stroke="#fff"
                strokeLinejoin="round"
                strokeWidth={1.8}
              />
            </motion.svg>
            <p
              aria-live="polite"
              className={cn(
                "absolute top-[22px] whitespace-nowrap rounded-2xl bg-[#6D3BFF] px-3 py-1.5 font-medium text-[13.5px] text-white leading-5 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.4)]",
                flip
                  ? "right-[6px] rounded-tr-[5px]"
                  : "left-[14px] rounded-tl-[5px]"
              )}
            >
              {step.say}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
