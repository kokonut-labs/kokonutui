"use client";

/**
 * @author: @dorianbaffier
 * @description: Countdown Timer
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const UNITS = [
  { id: "day", seconds: 86_400 },
  { id: "hour", seconds: 3600 },
  { id: "minute", seconds: 60 },
  { id: "second", seconds: 1 },
] as const;
/** Where the demo starts: 2 days, 7 hours and a bit. */
const DEMO_SECONDS = 2 * 86_400 + 7 * 3600 + 24 * 60 + 9;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const SIZES = {
  lead: "clamp(96px, 27cqi, 176px)",
  next: "clamp(48px, 13cqi, 84px)",
  alone: "clamp(150px, 44cqi, 240px)",
};

interface DigitProps {
  digit: number;
  up?: boolean;
  delay: number;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

function Face({ n, position }: { n: number; position: MotionValue<number> }) {
  const y = useTransform(position, (p) => {
    const offset = mod(n - p, 10);
    return `${(offset > 5 ? offset - 10 : offset) * 1.45}em`;
  });
  return (
    <motion.span
      className="absolute inset-[0.2em_0.08em] text-center"
      style={{ y }}
    >
      {n}
    </motion.span>
  );
}

/** One wheel of ten digits. It always turns the way the time is going. */
function Digit({ digit, up = false, delay }: DigitProps) {
  const position = useMotionValue(digit);
  const target = useRef(digit);
  const reduced = useReducedMotion();

  useEffect(() => {
    let step = digit - mod(target.current, 10);
    if (up && step < 0) {
      step += 10;
    } else if (!up && step > 0) {
      step -= 10;
    }
    target.current += step;
    // Also true after a turn was cut short, so it picks up where it stopped.
    if (position.get() === target.current) {
      return;
    }
    if (reduced) {
      position.set(target.current);
      return;
    }
    const run = animate(position, target.current, {
      type: "spring",
      visualDuration: 0.5,
      bounce: 0.12,
      delay,
    });
    return () => run.stop();
  }, [digit, up, delay, position, reduced]);

  return (
    <span
      className="relative -mx-[0.08em] -my-[0.2em] inline-block px-[0.08em] py-[0.2em] tabular-nums"
      style={{
        // A mask keeps the digits on the text's baseline; overflow would not.
        maskImage:
          "linear-gradient(to bottom, transparent, #000 0.24em, #000 calc(100% - 0.24em), transparent)",
      }}
    >
      <span className="invisible">0</span>
      {DIGITS.map((n) => (
        <Face key={n} n={n} position={position} />
      ))}
    </span>
  );
}

function RollingNumber({ value }: { value: string }) {
  const digits = [...value];
  return (
    <span className="inline-flex">
      {digits.map((digit, i) => {
        // Counted from the right, so 10 to 9 keeps its last digit.
        const place = digits.length - i;
        return (
          <Digit
            delay={(place - 1) * 0.018}
            digit={Number(digit)}
            key={place}
          />
        );
      })}
    </span>
  );
}

/** Seconds left, or null until the browser's clock is known. */
function useSecondsLeft(to: number | undefined, onEnd?: () => void) {
  const [left, setLeft] = useState<number | null>(null);
  const ended = useRef(onEnd);

  useEffect(() => {
    ended.current = onEnd;
  });

  useEffect(() => {
    const end = to ?? Date.now() + DEMO_SECONDS * 1000;
    const read = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
    let last = read();
    setLeft(last);
    if (last === 0) {
      return;
    }
    const timer = setInterval(() => {
      const now = read();
      if (now === last) {
        return;
      }
      last = now;
      setLeft(now);
      if (now === 0) {
        clearInterval(timer);
        ended.current?.();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [to]);

  return left;
}

/** The two biggest units with something left in them, and how much. */
function countUnits(left: number, locale: string) {
  const first = UNITS.findIndex((unit) => left >= unit.seconds);
  if (first < 0) {
    return [];
  }
  return UNITS.slice(first, first + 2).map((unit, i) => {
    const rest = i === 0 ? left : left % UNITS[first].seconds;
    const count = Math.floor(rest / unit.seconds);
    const parts = new Intl.NumberFormat(locale, {
      style: "unit",
      unit: unit.id,
      unitDisplay: "long",
    }).formatToParts(count);
    return {
      id: unit.id,
      count,
      name: parts.find((part) => part.type === "unit")?.value ?? unit.id,
      spoken: parts.map((part) => part.value).join(""),
    };
  });
}

export interface CountdownTimerProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The moment it counts down to. Without one it counts from two days. */
  to?: Date | string | number;
  /** The line above the time while it counts. */
  label?: ReactNode;
  /** What takes the time's place at zero. */
  doneText?: ReactNode;
  /** The line above it at zero. */
  doneLabel?: ReactNode;
  /** Language of the unit names. */
  locale?: string;
  /** Runs once, when the time runs out while the page is open. */
  onEnd?: () => void;
}

/**
 * A countdown that shows the two units that matter. When the bigger one runs
 * out it leaves, the next one grows into its place, and the last ten seconds
 * have the whole stage.
 */
export default function CountdownTimer({
  to,
  label = "Doors open in",
  doneText = "Come in.",
  doneLabel = "Friday 29 January, Seoul",
  locale = "en-US",
  onEnd,
  className,
  ...props
}: CountdownTimerProps) {
  const left = useSecondsLeft(
    to === undefined ? undefined : new Date(to).getTime(),
    onEnd
  );
  const reduced = useReducedMotion();
  const units = left === null ? [] : countUnits(left, locale);
  const done = left === 0;
  const spring = reduced
    ? { duration: 0 }
    : ({ type: "spring", visualDuration: 0.6, bounce: 0 } as const);

  const sizeOf = (index: number) => {
    if (units.length === 1) {
      return SIZES.alone;
    }
    return index === 0 ? SIZES.lead : SIZES.next;
  };

  return (
    <div
      {...props}
      className={cn(
        "@container w-full max-w-[620px] text-center text-zinc-900 dark:text-white",
        className
      )}
    >
      <p className="text-[15px] text-zinc-500 dark:text-zinc-400">
        {done ? doneLabel : label}
      </p>
      <div className="flex h-[210px] items-center justify-center overflow-hidden sm:h-[250px]">
        <div
          aria-label={units.map((unit) => unit.spoken).join(" ") || undefined}
          className="flex items-end justify-center"
          role="timer"
        >
          <AnimatePresence initial={false}>
            {units.map((unit, i) => (
              <motion.div
                animate={{ opacity: 1, width: "auto", filter: "blur(0px)" }}
                aria-hidden="true"
                className="flex flex-col items-center"
                exit={{ opacity: 0, width: 0, filter: "blur(12px)" }}
                initial={{ opacity: 0, width: 0, filter: "blur(12px)" }}
                key={unit.id}
                transition={spring}
              >
                <motion.span
                  animate={{ fontSize: sizeOf(i) }}
                  className="px-[0.09em] font-semibold leading-[0.74] tracking-[-0.05em]"
                  initial={false}
                  transition={spring}
                >
                  <RollingNumber
                    value={
                      i === 0
                        ? String(unit.count)
                        : String(unit.count).padStart(2, "0")
                    }
                  />
                </motion.span>
                <span
                  className={cn(
                    "mt-5 text-[14px] text-zinc-500 dark:text-zinc-400",
                    units.length === 1 && "invisible absolute"
                  )}
                >
                  {unit.name}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div aria-live="polite">
          {done ? (
            <motion.p
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              className="font-semibold text-[clamp(52px,15cqi,108px)] leading-none tracking-[-0.055em]"
              initial={{ opacity: 0, scale: 0.9, filter: "blur(12px)" }}
              transition={spring}
            >
              {doneText}
            </motion.p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
