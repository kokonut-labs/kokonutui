"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE_OUT, FOCUS, MUTED, Rolling, Swap } from "./shared";

const SUBTOTAL = 148;
const CODES: Record<string, { off: number; note: string } | { error: string }> =
  {
    HELLO20: { off: 0.2, note: "20% off your first order" },
    WINTER10: { off: 0.1, note: "10% off until January 31" },
    AUTUMN15: { error: "AUTUMN15 ended on November 30." },
  };

type State = "idle" | "checking" | "applied" | "error";

/** A ticket with a bite out of the top and bottom edge, at the perforation. */
const bite = (side: "left" | "right") =>
  `radial-gradient(circle 9px at ${side === "left" ? "100%" : "0%"} 0, transparent 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 9px at ${side === "left" ? "100%" : "0%"} 100%, transparent 98%, #000) bottom / 100% 51% no-repeat`;

/**
 * The field is the coupon. A code that works tears the stub off along the
 * perforation; a code that doesn't says why.
 */
export function CouponTicket() {
  const [code, setCode] = useState("HELLO20");
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const found = CODES[code];
  const applied = state === "applied" && found && "off" in found ? found : null;
  const total = applied ? SUBTOTAL * (1 - applied.off) : SUBTOTAL;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (applied) {
      remove();
      return;
    }
    if (!code || state === "checking") {
      return;
    }
    setState("checking");
    timer.current = setTimeout(() => {
      const match = CODES[code];
      if (match && "off" in match) {
        setState("applied");
        return;
      }
      setError(match?.error ?? `We don't know ${code}. Check the spelling?`);
      setState("error");
      setShake((n) => n + 1);
      input.current?.select();
    }, 550);
  };

  const remove = () => {
    setState("idle");
    requestAnimationFrame(() => input.current?.focus());
  };

  const paper = "bg-[#ffd9c7] dark:bg-[#4a2a1d]";
  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Order total"
        className={cn("w-full max-w-[400px] rounded-[28px] p-5", CARD)}
      >
        <form noValidate onSubmit={submit}>
          <motion.div
            animate={shake ? { x: [0, -7, 6, -4, 3, 0] } : undefined}
            className="relative flex h-[92px] text-[#5b2410] dark:text-[#ffd9c7]"
            key={shake}
            transition={{ duration: 0.38, ease: "easeOut" }}
          >
            <div
              className={cn(
                "flex min-w-0 flex-1 flex-col justify-center rounded-l-[18px] pl-5",
                paper
              )}
              style={{ mask: bite("left") }}
            >
              <label className="text-[13px] opacity-80" htmlFor="ticket-code">
                Coupon code
              </label>
              <input
                aria-describedby="ticket-note"
                aria-invalid={state === "error"}
                autoCapitalize="characters"
                autoComplete="off"
                className="w-full bg-transparent font-mono font-semibold text-[24px] uppercase leading-9 tracking-[0.06em] outline-hidden placeholder:text-current placeholder:opacity-35"
                id="ticket-code"
                maxLength={12}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase().replace(/\s/g, ""));
                  setState("idle");
                }}
                placeholder="HELLO20"
                readOnly={state === "applied" || state === "checking"}
                ref={input}
                spellCheck={false}
                value={code}
              />
            </div>
            <motion.div
              animate={
                applied ? { x: 5, y: 2, rotate: 5 } : { x: 0, y: 0, rotate: 0 }
              }
              className="relative w-[104px] shrink-0 origin-bottom-left"
              initial={false}
              transition={
                applied
                  ? { type: "spring", stiffness: 260, damping: 15 }
                  : { duration: 0.28, ease: EASE_OUT }
              }
            >
              <button
                aria-label={applied ? "Remove coupon" : "Apply coupon"}
                className={cn(
                  "group flex size-full items-center justify-center rounded-r-[18px] font-semibold text-[15px] transition-colors focus-visible:ring-inset",
                  applied
                    ? "bg-[#c93b12] text-white dark:bg-[#ff8a5c] dark:text-[#3b1507]"
                    : cn(paper, "hover:bg-[#ffcbb3] dark:hover:bg-[#5c3525]"),
                  FOCUS,
                  "disabled:opacity-100"
                )}
                style={{ mask: bite("right") }}
                type="submit"
              >
                <Swap
                  id={applied ? "off" : state === "checking" ? "wait" : "apply"}
                >
                  {applied && (
                    <span className="text-[22px] tracking-tight">
                      −{applied.off * 100}%
                    </span>
                  )}
                  {!applied && (state === "checking" ? "Checking" : "Apply")}
                </Swap>
              </button>
              {/* The perforation, gone once torn. */}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-[14px] left-[-1px] w-[2px] bg-[repeating-linear-gradient(to_bottom,currentColor_0_5px,transparent_5px_10px)] transition-opacity duration-150",
                  applied ? "opacity-0" : "opacity-35"
                )}
              />
            </motion.div>
          </motion.div>
          <div
            aria-live="polite"
            className="flex h-10 items-center justify-between gap-3 pt-2 text-[13px]"
            id="ticket-note"
          >
            <span
              className={cn(
                state === "error" ? "text-red-700 dark:text-red-400" : MUTED
              )}
            >
              <Swap id={`${state}-${shake}`}>
                {applied?.note}
                {state === "error" && error}
                {!applied && state !== "error" && "One code per order"}
              </Swap>
            </span>
            {applied && (
              <button
                className={cn(
                  "relative shrink-0 rounded font-medium underline-offset-4 after:absolute after:-inset-3 hover:underline",
                  FOCUS
                )}
                onClick={remove}
                type="button"
              >
                Remove
              </button>
            )}
          </div>
        </form>

        <div className="mt-3 flex items-baseline justify-between border-zinc-200 border-t pt-4 dark:border-white/10">
          <span className="text-[15px]">Total</span>
          <span className="flex items-baseline gap-2">
            <AnimatePresence>
              {applied && (
                <motion.s
                  animate={{ opacity: 1, x: 0 }}
                  className={cn("text-[15px] tabular-nums", MUTED)}
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0, x: 6 }}
                  transition={{ duration: 0.2 }}
                >
                  ${SUBTOTAL}
                </motion.s>
              )}
            </AnimatePresence>
            <Rolling
              className="font-semibold text-[22px] tracking-tight"
              format={(n) => `$${n.toFixed(2)}`}
              value={total}
            />
          </span>
        </div>
      </section>
    </MotionConfig>
  );
}
