"use client";

import { ArrowRight, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const NOT_DIGIT = /\D/g;
const DEMO_CODE = "482913";
const CELL = 48;
const GAP = 6;

type Status = "idle" | "checking" | "done" | "wrong";

export interface OtpInputProps extends Omit<ComponentProps<"div">, "children"> {
  length?: number;
  /** Check the code. Return false to reject it. */
  onComplete?: (code: string) => Promise<boolean> | boolean;
  /** Shows a link that types the demo code. */
  testCode?: string;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Percentages of the row, so it narrows on small phones. */
function tileFor(status: Status, count: number, length: number, scan: number) {
  const row = length * (CELL + GAP) - GAP;
  const share = (px: number) => `${(px / row) * 100}%`;
  const at = (i: number) => share(i * (CELL + GAP));
  if (status === "done") {
    return { left: "0%", width: "100%" };
  }
  if (status === "checking") {
    return { left: at(scan), width: share(CELL) };
  }
  return { left: at(Math.min(count, length - 1)), width: share(CELL) };
}

/** No boxes: one solid tile rides ahead of what you type, then checks it. */
export default function OtpInput({
  length = 6,
  onComplete,
  testCode = DEMO_CODE,
  className,
  ...props
}: OtpInputProps) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [scan, setScan] = useState(length - 1);
  const [focused, setFocused] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const run = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(
    () => () => {
      run.current += 1;
    },
    []
  );

  // The tile reads the code back, right to left and back again.
  const check = async (value: string) => {
    run.current += 1;
    const mine = run.current;
    await wait(160);
    if (mine !== run.current) {
      return;
    }
    setScan(length - 1);
    setStatus("checking");
    await wait(60);
    setScan(0);
    const [ok] = await Promise.all([
      onComplete ? onComplete(value) : value === testCode,
      wait(620),
    ]);
    if (mine !== run.current) {
      return;
    }
    if (ok) {
      setStatus("done");
      return;
    }
    // Wrong: the tile stays at the start and the digits are wiped behind it.
    setStatus("wrong");
    setCode("");
  };

  const write = (value: string) => {
    const digits = value.replace(NOT_DIGIT, "").slice(0, length);
    run.current += 1;
    setCode(digits);
    setStatus("idle");
    if (digits.length === length) {
      check(digits);
    }
  };

  const typeTest = async () => {
    inputRef.current?.focus({ preventScroll: true });
    write("");
    const mine = run.current;
    for (let i = 1; i <= length; i++) {
      await wait(reduceMotion ? 0 : 110);
      if (run.current !== mine + i - 1) {
        return;
      }
      write(testCode.slice(0, i));
    }
  };

  const done = status === "done";
  const tile = tileFor(status, code.length, length, scan);
  const width = length * (CELL + GAP) - GAP;

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-sm flex-col items-center text-center",
        className
      )}
    >
      <label
        className="font-medium text-xl text-zinc-900 tracking-tight dark:text-zinc-50"
        htmlFor={id}
      >
        Check your email
      </label>
      <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
        We sent a code to hana@acme.com
      </p>

      <div className="relative mt-7 h-16 w-full" style={{ maxWidth: width }}>
        <motion.span
          animate={tile}
          aria-hidden="true"
          className={cn(
            "absolute inset-y-0 rounded-2xl transition-[background-color,opacity] duration-200",
            done && "bg-emerald-600 dark:bg-emerald-600",
            status === "wrong" && "bg-red-600 dark:bg-red-600",
            (status === "idle" || status === "checking") && "bg-orange-600",
            !focused && status === "idle" && "opacity-90"
          )}
          initial={false}
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  type: "spring",
                  duration: status === "checking" ? 0.6 : 0.32,
                  bounce: status === "idle" ? 0.22 : 0,
                }
          }
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 flex select-none"
          style={{ gap: `${(GAP / width) * 100}%` }}
        >
          {Array.from({ length }, (_, i) => {
            const digit = code[i];
            const under =
              done ||
              (status === "checking" ? i === scan : i === code.length) ||
              (code.length === length && i === length - 1 && status === "idle");
            return (
              <span
                className="flex shrink-0 items-center justify-center"
                key={`cell-${i.toString()}`}
                style={{ width: `${(CELL / width) * 100}%` }}
              >
                {digit ? (
                  <span
                    className={cn(
                      "font-medium text-[34px] tabular-nums leading-none tracking-tight transition-colors duration-200",
                      under ? "text-white" : "text-zinc-900 dark:text-zinc-50"
                    )}
                  >
                    {digit}
                  </span>
                ) : (
                  <span
                    className={cn(
                      "h-[3px] rounded-full transition-[width,background-color] duration-200",
                      under
                        ? "w-4 bg-white"
                        : "w-3 bg-zinc-300 dark:bg-zinc-700"
                    )}
                  />
                )}
              </span>
            );
          })}
        </div>
        <input
          autoComplete="one-time-code"
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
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
      </div>

      <div className="mt-6 flex h-6 items-center gap-2 text-sm">
        <span
          aria-live="polite"
          className={cn(
            "flex items-center gap-1.5",
            status === "wrong"
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-500 dark:text-zinc-400"
          )}
        >
          {done && (
            <Check
              aria-hidden
              className="size-4 text-emerald-600 dark:text-emerald-400"
              strokeWidth={2.5}
            />
          )}
          {status === "idle" && "No email yet?"}
          {status === "checking" && "Reading it back"}
          {status === "wrong" && "That code didn't work."}
          {done && "You're signed in."}
        </span>
        {status !== "checking" && (
          <button
            className="relative flex items-center gap-1 rounded font-medium text-zinc-900 outline-none after:absolute after:-inset-3 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-100"
            onClick={done ? () => write("") : typeTest}
            type="button"
          >
            {done ? "Start over" : "Use test code"}
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
