"use client";

import { ArrowRight, Check, Pencil } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  COUNTRIES,
  countryOf,
  Flag,
  group,
  maxDigits,
  readPhone,
} from "./countries";

const _EASE_OUT = [0.23, 1, 0.32, 1] as const;
const NOT_DIGIT = /\D/g;
const LENGTH = 6;

type Step = "phone" | "sending" | "code" | "checking" | "done";

export interface PhoneInputProps
  extends Omit<ComponentProps<"div">, "children"> {
  defaultCountry?: string;
  /** National digits. */
  defaultValue?: string;
  /** Text the code. Resolves once it's sent. */
  onSend?: (phone: string) => Promise<void> | void;
  /** Check the code. Return false to reject it. */
  onVerify?: (code: string) => Promise<boolean> | boolean;
  /** Seconds before a new code can be asked for. */
  resendAfter?: number;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Phone sign-in in one row. Send, and the number moves up out of the way
 * while the same field opens into six slots for the code.
 */
export default function PhoneInput({
  defaultCountry = "FR",
  defaultValue = "612345678",
  onSend,
  onVerify,
  resendAfter = 30,
  className,
  ...props
}: PhoneInputProps) {
  const [country, setCountry] = useState(countryOf(defaultCountry));
  const [digits, setDigits] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("phone");
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [left, setLeft] = useState(0);
  const [focused, setFocused] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const x = useMotionValue(0);
  const run = useRef(0);
  const phoneRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const full = digits.length === maxDigits(country);
  const shown = draft ?? group(digits, country.groups);
  const pretty = `+${country.dial} ${shown}`;
  const onPhone = step === "phone" || step === "sending";
  const done = step === "done";

  useEffect(
    () => () => {
      run.current += 1;
    },
    []
  );

  useEffect(() => {
    if (left <= 0) {
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  useEffect(() => {
    if (step === "code") {
      codeRef.current?.focus({ preventScroll: true });
    }
  }, [step]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!full || step === "sending") {
      return;
    }
    run.current += 1;
    const mine = run.current;
    setStep("sending");
    await (onSend?.(`+${country.dial}${digits}`) ?? wait(700));
    if (mine !== run.current) {
      return;
    }
    setCode("");
    setLeft(resendAfter);
    setStep("code");
  };

  const edit = () => {
    run.current += 1;
    setCode("");
    setWrong(false);
    setStep("phone");
    requestAnimationFrame(() => {
      const input = phoneRef.current;
      input?.focus({ preventScroll: true });
      input?.setSelectionRange(input.value.length, input.value.length);
    });
  };

  const writeCode = async (raw: string) => {
    if (step !== "code") {
      return;
    }
    const next = raw.replace(NOT_DIGIT, "").slice(0, LENGTH);
    setCode(next);
    setWrong(false);
    if (next.length < LENGTH) {
      return;
    }
    run.current += 1;
    const mine = run.current;
    setStep("checking");
    const [ok] = await Promise.all([
      onVerify ? onVerify(next) : next !== "000000",
      wait(700),
    ]);
    if (mine !== run.current) {
      return;
    }
    if (ok) {
      setStep("done");
      return;
    }
    setWrong(true);
    setCode("");
    setStep("code");
    if (!reduceMotion) {
      animate(x, [0, -8, 6, -4, 2, 0], { duration: 0.36, ease: "easeOut" });
    }
  };

  const slide = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.5, bounce: 0.1 } as const);

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      {/* The line above: a label first, then the number itself. */}
      <div className="relative flex h-7 items-center justify-between text-[15px]">
        <label
          className={cn(
            "font-medium text-zinc-900 transition-opacity duration-150 dark:text-zinc-100",
            !onPhone && "opacity-0"
          )}
          htmlFor={`${id}-phone`}
        >
          Sign in with your phone
        </label>
        {!onPhone && (
          <div className="absolute inset-y-0 left-0 flex items-center gap-2.5">
            <motion.span
              className="whitespace-nowrap font-medium text-zinc-900 tabular-nums dark:text-zinc-50"
              layoutId={`${id}-number`}
              transition={slide}
            >
              {pretty}
            </motion.span>
            {!done && (
              <motion.button
                animate={{ opacity: 1 }}
                aria-label="Change number"
                className="relative flex size-6 items-center justify-center rounded-md text-zinc-500 outline-none after:absolute after:-inset-2.5 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
                initial={{ opacity: 0 }}
                onClick={edit}
                transition={{ delay: 0.25, duration: 0.2 }}
                type="button"
              >
                <Pencil aria-hidden className="size-3.5" />
              </motion.button>
            )}
          </div>
        )}
      </div>

      <motion.div
        className={cn(
          "relative mt-2 h-16 rounded-[22px] border bg-white transition-[border-color,box-shadow,background-color] duration-200 dark:bg-zinc-900",
          done &&
            "border-emerald-600 bg-emerald-600 dark:border-emerald-600 dark:bg-emerald-600",
          !done && focused
            ? "border-zinc-400 ring-4 ring-zinc-900/5 dark:border-zinc-600 dark:ring-white/5"
            : !done && "border-zinc-200 dark:border-zinc-800"
        )}
        style={{ x }}
      >
        {onPhone && (
          <form className="flex h-full items-center pr-2" onSubmit={send}>
            <motion.label
              animate={{ opacity: 1 }}
              className="relative ml-2 flex h-12 shrink-0 items-center rounded-[14px] px-3 focus-within:ring-2 focus-within:ring-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              initial={false}
            >
              <Flag
                className="h-[18px] w-[27px] rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
                code={country.code}
              />
              <select
                aria-label="Country"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(event) => {
                  const next = countryOf(event.target.value);
                  setCountry(next);
                  setDraft(null);
                  setDigits(digits.slice(0, maxDigits(next)));
                  phoneRef.current?.focus();
                }}
                value={country.code}
              >
                {COUNTRIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} (+{item.dial})
                  </option>
                ))}
              </select>
            </motion.label>
            <div className="relative h-full min-w-0 flex-1">
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1 -mt-3 whitespace-pre text-[17px] text-zinc-900 tabular-nums leading-6 dark:text-zinc-50"
                layoutId={`${id}-number`}
                transition={slide}
              >
                {draft ?? pretty}
              </motion.span>
              <input
                aria-label="Phone number"
                autoComplete="tel"
                className="absolute inset-0 h-full w-full bg-transparent text-[17px] text-transparent tabular-nums caret-zinc-900 outline-none dark:caret-zinc-50"
                id={`${id}-phone`}
                inputMode="tel"
                onBlur={() => setFocused(false)}
                onChange={(event) => {
                  const raw = event.target.value;
                  // The code is part of the text, so read past it.
                  const prefix = `+${country.dial}`;
                  const national = raw.startsWith(prefix)
                    ? raw.slice(prefix.length)
                    : raw;
                  const read = readPhone(national, country);
                  setDraft(read.draft);
                  setCountry(read.country);
                  setDigits(read.digits);
                }}
                onFocus={() => setFocused(true)}
                readOnly={step === "sending"}
                ref={phoneRef}
                style={{ paddingLeft: 4 }}
                type="tel"
                value={draft ?? pretty}
              />
            </div>
            <button
              aria-disabled={!full}
              aria-label="Text me a code"
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
                full
                  ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
              )}
              type="submit"
            >
              {step === "sending" ? (
                <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              ) : (
                <ArrowRight aria-hidden className="size-5" />
              )}
            </button>
          </form>
        )}

        {!onPhone && (
          <div className="absolute inset-0">
            <div aria-hidden="true" className="flex h-full items-center px-2">
              {Array.from({ length: LENGTH }, (_, i) => {
                const isNext = step === "code" && focused && i === code.length;
                return (
                  <motion.span
                    animate={{ opacity: 1, x: 0 }}
                    className="flex h-full flex-1 items-center justify-center"
                    // The slots open outward from the middle of the field.
                    initial={{
                      opacity: 0,
                      x: reduceMotion ? 0 : (2.5 - i) * 26,
                    }}
                    key={`slot-${i.toString()}`}
                    transition={{ ...slide, delay: reduceMotion ? 0 : 0.08 }}
                  >
                    <span
                      className={cn(
                        "flex h-11 w-10 items-center justify-center rounded-xl font-medium text-[22px] tabular-nums transition-colors duration-200",
                        done
                          ? "text-white"
                          : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50",
                        isNext && "ring-2 ring-zinc-900 dark:ring-zinc-200",
                        step === "checking" &&
                          "text-zinc-500 dark:text-zinc-400"
                      )}
                    >
                      {code[i]}
                    </span>
                  </motion.span>
                );
              })}
            </div>
            <input
              aria-label="Code from the text message"
              autoComplete="one-time-code"
              className="absolute inset-0 h-full w-full bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
              disabled={done}
              inputMode="numeric"
              maxLength={LENGTH}
              onBlur={() => setFocused(false)}
              onChange={(event) => writeCode(event.target.value)}
              onFocus={() => setFocused(true)}
              ref={codeRef}
              value={code}
            />
          </div>
        )}
      </motion.div>

      <div className="relative mt-3 h-5 text-[13px]">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-between text-zinc-500 dark:text-zinc-400"
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            initial={{ opacity: 0 }}
            key={`${onPhone}-${done}-${wrong}`}
            transition={{ duration: 0.2 }}
          >
            {onPhone && <span>We'll text you a 6-digit code</span>}
            {!(onPhone || done) && (
              <CodeHelp
                left={left}
                onResend={() => {
                  setLeft(resendAfter);
                  onSend?.(`+${country.dial}${digits}`);
                }}
                wrong={wrong}
              />
            )}
            {done && (
              <>
                <output className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                  <Check aria-hidden className="size-4" strokeWidth={2.5} />
                  You're signed in
                </output>
                <button
                  className="relative rounded outline-none after:absolute after:-inset-3 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:text-zinc-100"
                  onClick={edit}
                  type="button"
                >
                  Start over
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function CodeHelp({
  left,
  wrong,
  onResend,
}: {
  left: number;
  wrong: boolean;
  onResend: () => void;
}) {
  return (
    <>
      <output className={cn(wrong && "text-red-600 dark:text-red-400")}>
        {wrong ? "That code didn't work" : "Any six digits work here"}
      </output>
      {left > 0 ? (
        <span className="tabular-nums">New code in {left}s</span>
      ) : (
        <button
          className="relative rounded font-medium text-zinc-900 outline-none after:absolute after:-inset-3 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-100"
          onClick={onResend}
          type="button"
        >
          Send a new code
        </button>
      )}
    </>
  );
}
