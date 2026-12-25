"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type ChangeEvent,
  type ComponentProps,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const NOT_DIGIT = /\D/g;
const DEMO_CODE = "482913";
/** Height of one number on a drum, in px. */
const STEP = 34;
const DRUM = ["", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ""];

type Status = "idle" | "checking" | "open" | "wrong";

export interface OtpInputProps extends Omit<ComponentProps<"div">, "children"> {
  length?: number;
  /** Check the code. Return false to reject it. */
  onComplete?: (code: string) => Promise<boolean> | boolean;
  /** Shows a link that types the demo code. */
  testCode?: string;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const COPY: Record<Status, string> = {
  idle: "Enter the code we sent you",
  checking: "Trying the code",
  open: "Unlocked, you're in",
  wrong: "That's not it. Try again",
};

/** A combination lock: every digit rolls its own drum into place. */
export default function OtpInput({
  length = 6,
  onComplete,
  testCode = DEMO_CODE,
  className,
  ...props
}: OtpInputProps) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [focused, setFocused] = useState(false);
  // How many digits landed at once, so a paste rolls the drums in turn.
  const [burst, setBurst] = useState({ from: 0, at: 0 });
  const reduceMotion = Boolean(useReducedMotion());
  const x = useMotionValue(0);
  const run = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(
    () => () => {
      run.current += 1;
    },
    []
  );

  const check = async (value: string) => {
    run.current += 1;
    const mine = run.current;
    setStatus("checking");
    await wait(reduceMotion ? 300 : 900);
    const ok = onComplete ? await onComplete(value) : value === testCode;
    if (mine !== run.current) {
      return;
    }
    if (ok) {
      setStatus("open");
      return;
    }
    setStatus("wrong");
    if (!reduceMotion) {
      animate(x, [0, -7, 6, -4, 3, 0], { duration: 0.4, ease: "easeOut" });
    }
    await wait(450);
    if (mine === run.current) {
      setBurst({ from: 0, at: Date.now() });
      setCode("");
    }
  };

  const write = (next: string) => {
    if (status === "checking") {
      return;
    }
    const digits = next.replace(NOT_DIGIT, "").slice(0, length);
    run.current += 1;
    setBurst({ from: code.length, at: Date.now() });
    setCode(digits);
    setStatus("idle");
    if (digits.length === length) {
      check(digits);
    }
  };

  const open = status === "open";
  const active = Math.min(code.length, length - 1);

  return (
    <div
      {...props}
      className={cn("flex w-full max-w-sm flex-col items-center", className)}
    >
      {/* The shackle. Its left leg stays in the body, so the lock swings open. */}
      <motion.svg
        animate={{ y: open ? 0 : 26 }}
        aria-hidden="true"
        className="relative z-0 h-[92px] w-[132px]"
        fill="none"
        initial={false}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: "spring", duration: 0.5, bounce: 0.35 }
        }
        viewBox="0 0 132 92"
      >
        <title>Lock</title>
        <path
          className={cn(
            "transition-[stroke] duration-300",
            open
              ? "stroke-emerald-600 dark:stroke-emerald-500"
              : "stroke-zinc-300 dark:stroke-zinc-700"
          )}
          d="M17 140V62a49 49 0 0 1 98 0v8"
          strokeLinecap="round"
          strokeWidth="18"
        />
        <path
          className={cn(
            "transition-[stroke] duration-300",
            open
              ? "stroke-emerald-400 dark:stroke-emerald-300"
              : "stroke-zinc-100 dark:stroke-zinc-500"
          )}
          d="M13 140V62a53 53 0 0 1 60-52.500"
          strokeLinecap="round"
          strokeWidth="3"
        />
      </motion.svg>

      <motion.div
        className="relative z-10 w-full rounded-[32px] border border-zinc-200 bg-white px-5 pt-6 pb-5 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.18)] dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none"
        style={{ x }}
      >
        <label className="sr-only" htmlFor={id}>
          One-time code
        </label>
        <div className="relative">
          <div aria-hidden="true" className="flex justify-between gap-1.5">
            {Array.from({ length }, (_, i) => (
              <Drum
                active={focused && !open && i === active}
                delay={reduceMotion ? 0 : Math.max(0, i - burst.from) * 0.055}
                digit={code[i]}
                key={`drum-${i.toString()}`}
                open={open}
                still={reduceMotion}
              />
            ))}
          </div>
          <input
            autoComplete="one-time-code"
            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
            disabled={open}
            id={id}
            inputMode="numeric"
            maxLength={length}
            onBlur={() => setFocused(false)}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              write(event.target.value)
            }
            onFocus={() => setFocused(true)}
            onSelect={(event) => {
              const end = event.currentTarget.value.length;
              event.currentTarget.setSelectionRange(end, end);
            }}
            ref={inputRef}
            value={code}
          />
        </div>
        <div className="mt-5 flex h-5 items-center justify-between text-[13px]">
          <p
            aria-live="polite"
            className={cn(
              "transition-colors duration-200",
              status === "wrong" && "text-red-600 dark:text-red-400",
              open && "text-emerald-700 dark:text-emerald-400",
              (status === "idle" || status === "checking") &&
                "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {COPY[status]}
          </p>
          <button
            className="relative rounded font-medium text-zinc-900 outline-none after:absolute after:-inset-3 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-100"
            onClick={() => {
              if (open) {
                run.current += 1;
                setBurst({ from: 0, at: Date.now() });
                setCode("");
                setStatus("idle");
              } else {
                inputRef.current?.focus();
                write(testCode);
              }
            }}
            type="button"
          >
            {open ? "Lock" : "Use test code"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Drum({
  digit,
  active,
  open,
  delay,
  still,
}: {
  digit?: string;
  active: boolean;
  open: boolean;
  delay: number;
  still: boolean;
}) {
  const index = digit === undefined ? 0 : Number(digit) + 1;
  return (
    <div
      className={cn(
        "relative h-[72px] min-w-0 flex-1 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-inset transition-shadow duration-150 dark:bg-zinc-950",
        active
          ? "ring-2 ring-zinc-900 dark:ring-zinc-200"
          : "ring-zinc-200 dark:ring-zinc-800"
      )}
    >
      <motion.div
        animate={{ y: -index * STEP }}
        className="absolute inset-x-0"
        initial={false}
        style={{ top: (72 - STEP) / 2 }}
        transition={
          still
            ? { duration: 0 }
            : { type: "spring", stiffness: 210, damping: 21, delay }
        }
      >
        {DRUM.map((n, i) => (
          <span
            className={cn(
              "flex items-center justify-center font-medium text-[26px] tabular-nums transition-colors duration-200",
              i === index && open
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-zinc-900 dark:text-zinc-50"
            )}
            key={`${n}-${i.toString()}`}
            style={{ height: STEP }}
          >
            {n === "" ? (
              <span className="size-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            ) : (
              n
            )}
          </span>
        ))}
      </motion.div>
      {/* The drum's curve: it darkens as it turns away from you. */}
      <span className="absolute inset-0 rounded-xl bg-[linear-gradient(to_bottom,rgb(228_228_231/0.98)_0%,rgb(244_244_245/0.75)_22%,transparent_38%,transparent_62%,rgb(244_244_245/0.75)_78%,rgb(228_228_231/0.98)_100%)] dark:bg-[linear-gradient(to_bottom,rgb(9_9_11/0.98)_0%,rgb(9_9_11/0.7)_22%,transparent_38%,transparent_62%,rgb(9_9_11/0.7)_78%,rgb(9_9_11/0.98)_100%)]" />
      <span className="absolute inset-0 rounded-xl ring-1 ring-black/[0.06] ring-inset dark:ring-white/[0.07]" />
    </div>
  );
}
