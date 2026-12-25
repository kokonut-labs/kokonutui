"use client";

import { X } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, FOCUS, INK, MUTED, Rolling, Swap } from "./shared";

const ITEMS = 148;
const DELIVERY = 9;
const SPRING = { type: "spring", stiffness: 420, damping: 38 } as const;

type State = "closed" | "open" | "checking" | "applied";

/**
 * Coupon code as a line of the order summary. The line opens into a field,
 * and a good code shrinks the field to a tag that carries its own amount.
 */
export function CouponInline() {
  const [state, setState] = useState<State>("closed");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [width, setWidth] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const applied = state === "applied";
  const off = applied ? 29.6 : 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!code) {
      return;
    }
    setState("checking");
    timer.current = setTimeout(() => {
      if (code === "HELLO20") {
        setWidth((ruler.current?.offsetWidth ?? 80) + 50);
        setState("applied");
        return;
      }
      setError("That code isn't active. Try HELLO20.");
      setState("open");
      input.current?.focus();
    }, 500);
  };

  const close = () => {
    setState("closed");
    setCode("");
    setError("");
    requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <section
        aria-label="Order summary"
        className={cn("w-full max-w-[400px] rounded-[28px] p-5", CARD)}
      >
        <h3 className="font-semibold text-[17px] tracking-tight">
          Order summary
        </h3>
        <dl className="mt-4 space-y-2.5 text-[15px]">
          <div className="flex justify-between">
            <dt className={MUTED}>3 items</dt>
            <dd className="tabular-nums">${ITEMS}</dd>
          </div>
          <div className="flex justify-between">
            <dt className={MUTED}>Delivery</dt>
            <dd className="tabular-nums">${DELIVERY}</dd>
          </div>
        </dl>

        <div className="relative mt-2.5 h-[52px]">
          <span
            aria-hidden="true"
            className="invisible absolute font-medium text-[15px] tracking-wide"
            ref={ruler}
          >
            {code}
          </span>
          {state === "closed" ? (
            <button
              className={cn(
                "-ml-2 flex h-11 items-center gap-2 rounded-xl px-2 font-medium text-[15px] transition-colors hover:bg-zinc-100 dark:hover:bg-white/10",
                FOCUS
              )}
              onClick={() => {
                setState("open");
                requestAnimationFrame(() => input.current?.focus());
              }}
              ref={opener}
              type="button"
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 16 16">
                <path
                  d="M8 2.5v11M2.5 8h11"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.5"
                />
              </svg>
              Add a coupon code
            </button>
          ) : (
            <form
              className="flex h-11 items-center justify-between"
              noValidate
              onSubmit={submit}
            >
              <motion.div
                animate={{
                  width: applied ? width : "100%",
                  height: applied ? 34 : 44,
                  borderRadius: applied ? 10 : 14,
                }}
                className={cn(
                  "relative flex items-center overflow-hidden transition-colors duration-200",
                  applied
                    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200"
                    : "bg-zinc-100 ring-zinc-900/15 ring-inset focus-within:ring-2 dark:bg-white/[0.07] dark:ring-white/25",
                  error &&
                    !applied &&
                    "ring-2 ring-red-600/60 dark:ring-red-400/60"
                )}
                initial={{ width: "40%", height: 44, borderRadius: 14 }}
              >
                <input
                  aria-describedby="inline-error"
                  aria-invalid={Boolean(error)}
                  aria-label="Coupon code"
                  autoCapitalize="characters"
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent pl-3 font-medium text-[15px] tracking-wide outline-hidden placeholder:font-normal placeholder:text-zinc-500 placeholder:tracking-normal dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
                  maxLength={14}
                  onChange={(event) => {
                    setCode(
                      event.target.value.toUpperCase().replace(/\s/g, "")
                    );
                    setError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      close();
                    }
                  }}
                  placeholder="Try HELLO20"
                  readOnly={applied || state === "checking"}
                  ref={input}
                  spellCheck={false}
                  tabIndex={applied ? -1 : undefined}
                  value={code}
                />
                {applied ? (
                  <button
                    aria-label={`Remove ${code}`}
                    className={cn(
                      "relative mr-1 flex size-[26px] shrink-0 items-center justify-center rounded-md transition-colors hover:bg-emerald-900/10 dark:hover:bg-white/10",
                      FOCUS
                    )}
                    onClick={close}
                    type="button"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                ) : (
                  <button
                    className={cn(
                      "mr-1 h-9 shrink-0 rounded-[10px] px-3.5 font-medium text-[14px] transition-colors disabled:bg-transparent disabled:text-zinc-500 dark:disabled:text-zinc-400",
                      INK,
                      FOCUS
                    )}
                    disabled={!code}
                    type="submit"
                  >
                    <Swap id={state}>
                      {state === "checking" ? "Checking" : "Apply"}
                    </Swap>
                  </button>
                )}
              </motion.div>
              {applied && (
                <motion.span
                  animate={{ opacity: 1, x: 0 }}
                  className="font-medium text-[15px] text-emerald-700 tabular-nums dark:text-emerald-400"
                  initial={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.25, delay: 0.12 }}
                >
                  −$29.60
                </motion.span>
              )}
            </form>
          )}
        </div>
        <p
          aria-live="polite"
          className="h-5 text-[13px] text-red-700 dark:text-red-400"
          id="inline-error"
        >
          {applied ? "" : error}
        </p>

        <div className="mt-2 flex items-baseline justify-between border-zinc-200 border-t pt-4 dark:border-white/10">
          <span className="font-medium text-[15px]">Total</span>
          <Rolling
            className="font-semibold text-[22px] tracking-tight"
            format={(n) => `$${n.toFixed(2)}`}
            value={ITEMS + DELIVERY - off}
          />
        </div>
      </section>
    </MotionConfig>
  );
}
