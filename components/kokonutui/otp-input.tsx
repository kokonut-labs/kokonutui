"use client";

/**
 * @author: @dorianbaffier
 * @description: OTP Input
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, MessageSquare } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const NOT_DIGIT = /\D/g;
const DEMO_CODE = "482913";

type Status = "idle" | "checking" | "done" | "wrong";
interface Flight {
  x: number;
  y: number;
}

export interface OtpInputProps extends Omit<ComponentProps<"div">, "children"> {
  label?: string;
  /** Where you sent the code, such as "•• 32" or "h•••@acme.com". */
  sentTo?: string;
  length?: number;
  /** A code you already have, from WebOTP or the clipboard. Null hides it. */
  suggestion?: string | null;
  /** Where the suggested code came from. */
  source?: string;
  /** Check the code. Return false to reject it. */
  onComplete?: (code: string) => Promise<boolean> | boolean;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Six slots, and the code from your messages one tap away: it flies in. */
export default function OtpInput({
  label = "Enter your code",
  sentTo = "•• 32",
  length = 6,
  suggestion = DEMO_CODE,
  source = "Messages",
  onComplete,
  className,
  ...props
}: OtpInputProps) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [focused, setFocused] = useState(false);
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const reduceMotion = Boolean(useReducedMotion());
  const x = useMotionValue(0);
  const run = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const chips = useRef<(HTMLSpanElement | null)[]>([]);
  const id = useId();

  useEffect(
    () => () => {
      run.current += 1;
    },
    []
  );

  const check = async (value: string, delay: number) => {
    run.current += 1;
    const mine = run.current;
    await wait(delay);
    if (mine !== run.current) {
      return;
    }
    setStatus("checking");
    // Long enough to read, however fast the answer comes.
    await wait(700);
    if (mine !== run.current) {
      return;
    }
    const ok = onComplete ? await onComplete(value) : value === DEMO_CODE;
    if (mine !== run.current) {
      return;
    }
    setFlights(null);
    if (ok) {
      setStatus("done");
      return;
    }
    setStatus("wrong");
    setCode("");
    if (!reduceMotion) {
      animate(x, [0, -8, 6, -4, 2, 0], { duration: 0.36, ease: "easeOut" });
    }
  };

  const write = (value: string) => {
    const digits = value.replace(NOT_DIGIT, "").slice(0, length);
    run.current += 1;
    setFlights(null);
    setStatus("idle");
    setCode(digits);
    if (digits.length === length) {
      check(digits, 120);
    }
  };

  const accept = () => {
    const next = (suggestion ?? "").slice(0, length);
    const from = chips.current.map((el) => el?.getBoundingClientRect());
    const to = slots.current.map((el) => el?.getBoundingClientRect());
    setFlights(
      reduceMotion
        ? null
        : from.map((a, i) => {
            const b = to[i];
            return a && b
              ? {
                  x: a.left + a.width / 2 - (b.left + b.width / 2),
                  y: a.top + a.height / 2 - (b.top + b.height / 2),
                }
              : { x: 0, y: 0 };
          })
    );
    setStatus("idle");
    setCode(next);
    inputRef.current?.focus({ preventScroll: true });
    if (next.length === length) {
      check(next, reduceMotion ? 0 : 620);
    }
  };

  const done = status === "done";
  const offered = Boolean(suggestion) && code.length === 0;
  const half = length % 2 === 0 ? length / 2 : -1;

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <div className="flex items-baseline justify-between">
        <label
          className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
          htmlFor={id}
        >
          {label}
        </label>
        <span
          aria-live="polite"
          className={cn(
            "text-[13px] transition-colors duration-200",
            status === "wrong"
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-500 dark:text-zinc-400"
          )}
        >
          {status === "wrong" && "Wrong code"}
          {status === "checking" && "Checking"}
          {status === "idle" && sentTo && `Sent to ${sentTo}`}
        </span>
      </div>

      <motion.div className="relative mt-3 flex gap-2" style={{ x }}>
        {Array.from({ length }, (_, i) => {
          const digit = code[i];
          const flight = flights?.[i];
          const isActive =
            focused &&
            status !== "done" &&
            i === Math.min(code.length, length - 1);
          return (
            <span
              aria-hidden="true"
              className={cn(
                "relative flex h-15 min-w-0 flex-1 items-center justify-center rounded-2xl border font-medium text-2xl tabular-nums transition-[border-color,background-color,color,box-shadow] duration-200",
                i === half && "ml-2",
                done
                  ? "border-emerald-600/40 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50",
                isActive &&
                  !digit &&
                  "border-zinc-900 ring-4 ring-zinc-900/[0.06] dark:border-zinc-300 dark:ring-white/10"
              )}
              key={`slot-${i.toString()}`}
              ref={(el) => {
                slots.current[i] = el;
              }}
              style={{ transitionDelay: done ? `${i * 45}ms` : undefined }}
            >
              {digit && (
                <motion.span
                  animate={{ x: 0, y: 0, scale: 1 }}
                  className="absolute z-10"
                  initial={
                    flight ? { x: flight.x, y: flight.y, scale: 0.62 } : false
                  }
                  key={flight ? "flown" : "typed"}
                  // Sideways and upward run on different curves: that's the arc.
                  transition={{
                    delay: i * 0.05,
                    x: { duration: 0.42, ease: EASE_OUT, delay: i * 0.05 },
                    y: {
                      duration: 0.42,
                      ease: [0.5, 0, 0.2, 1],
                      delay: i * 0.05,
                    },
                    scale: { duration: 0.42, ease: EASE_OUT, delay: i * 0.05 },
                  }}
                >
                  {digit}
                </motion.span>
              )}
              {isActive && !digit && (
                <span className="h-6 w-0.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
              )}
            </span>
          );
        })}
        <input
          autoComplete="one-time-code"
          className="absolute inset-0 z-20 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
          id={id}
          inputMode="numeric"
          maxLength={length}
          onBlur={() => setFocused(false)}
          onChange={(event) => write(event.target.value)}
          onFocus={() => setFocused(true)}
          readOnly={status === "checking" || done}
          ref={inputRef}
          value={code}
        />
      </motion.div>

      <div className="relative mt-3 h-14">
        <AnimatePresence initial={false}>
          {offered && (
            <motion.button
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-0 flex items-center gap-3 rounded-2xl bg-zinc-100 pr-4 pl-2.5 text-left outline-none transition-colors duration-150 hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:hover:bg-zinc-800"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              initial={{ opacity: 0, y: 6 }}
              key="offer"
              onClick={accept}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              type="button"
            >
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-[#34c759] text-white">
                <MessageSquare
                  aria-hidden
                  className="size-[18px] fill-current"
                  strokeWidth={0}
                />
              </span>
              <span className="flex-1 text-[13px] text-zinc-600 leading-tight dark:text-zinc-400">
                From {source}
                <span className="block text-zinc-500">just now</span>
              </span>
              <span className="flex font-medium text-[17px] text-zinc-900 tabular-nums tracking-wide dark:text-zinc-50">
                {[...(suggestion ?? "")].map((digit, i) => (
                  <span
                    className={cn(i === half && "ml-1.5")}
                    key={`chip-${i.toString()}`}
                    ref={(el) => {
                      chips.current[i] = el;
                    }}
                  >
                    {digit}
                  </span>
                ))}
              </span>
            </motion.button>
          )}
          {done && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-0 flex items-center justify-between px-1 text-sm"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0, y: 6 }}
              key="done"
              transition={{ duration: 0.25, ease: EASE_OUT, delay: 0.2 }}
            >
              <span className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400">
                <Check aria-hidden className="size-4" strokeWidth={2.5} />
                Code verified
              </span>
              <button
                className="relative rounded text-zinc-500 outline-none transition-colors duration-150 after:absolute after:-inset-3 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
                onClick={() => write("")}
                type="button"
              >
                Start over
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
