"use client";

import { Check, Eye, EyeOff } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ChangeEvent,
  type ComponentProps,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const ROW = 60;

export interface PasswordInputProps
  extends Omit<ComponentProps<"div">, "defaultValue"> {
  defaultValue?: string;
  defaultConfirmation?: string;
  minLength?: number;
  /** Called with the password once both rows match, and with null when not. */
  onMatch?: (password: string | null) => void;
}

/**
 * New password and its confirmation, one above the other. Each repeated
 * letter links to the one above it, so a typo shows exactly where it is.
 */
export default function PasswordInput({
  defaultValue = "Tangerine7",
  defaultConfirmation = "Tangeri",
  minLength = 8,
  onMatch,
  className,
  ...props
}: PasswordInputProps) {
  const [first, setFirst] = useState(defaultValue);
  const [second, setSecond] = useState(defaultConfirmation);
  const [visible, setVisible] = useState(false);
  const [merged, setMerged] = useState(false);
  const [scroll, setScroll] = useState(0);
  const reduceMotion = Boolean(useReducedMotion());
  const firstRef = useRef<HTMLInputElement>(null);
  const secondRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();

  const longEnough = first.length >= minLength;
  const matches = longEnough && first === second;
  const wrongAt = [...second].findIndex((char, i) => char !== first[i]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const settle = (a: string, b: string) => {
    clearTimeout(timer.current);
    setMerged(false);
    const match = a.length >= minLength && a === b;
    onMatch?.(match ? a : null);
    if (match) {
      timer.current = setTimeout(() => {
        setMerged(true);
        secondRef.current?.blur();
      }, 420);
    }
  };

  const edit = () => {
    setMerged(false);
    setSecond("");
    requestAnimationFrame(() => {
      const input = firstRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    });
  };

  const syncScroll = (from: RefObject<HTMLInputElement | null>) => {
    const left = from.current?.scrollLeft ?? 0;
    const other = from === firstRef ? secondRef.current : firstRef.current;
    if (other) {
      other.scrollLeft = left;
    }
    setScroll(left);
  };

  let note = longEnough
    ? "Type it once more"
    : `At least ${minLength} characters`;
  if (wrongAt >= 0) {
    note = `Letter ${wrongAt + 1} is different`;
  } else if (matches) {
    note = "Both match";
  }

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.45, bounce: 0.12 } as const);

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <div className="flex items-baseline justify-between">
        <span className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100">
          New password
        </span>
        <button
          aria-label="Show both passwords"
          aria-pressed={visible}
          className="relative flex items-center gap-1.5 rounded font-medium text-[13px] text-zinc-600 outline-none transition-colors duration-150 after:absolute after:-inset-3 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
          onClick={() => setVisible(!visible)}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden className="size-3.5" />
          ) : (
            <Eye aria-hidden className="size-3.5" />
          )}
          {visible ? "Hide" : "Show"}
        </button>
      </div>

      {/* Holds the height of two rows, so nothing below moves when they zip. */}
      <div className="mt-2.5" style={{ height: ROW * 2 + 2 }}>
        <motion.div
          animate={{ height: merged ? ROW + 2 : ROW * 2 + 2 }}
          className={cn(
            "relative overflow-hidden rounded-[22px] border bg-white transition-[border-color,box-shadow] duration-200 focus-within:ring-4 dark:bg-zinc-900",
            matches
              ? "border-emerald-600/50 focus-within:ring-emerald-600/10 dark:border-emerald-500/40"
              : "border-zinc-200 focus-within:border-zinc-400 focus-within:ring-zinc-900/5 dark:border-zinc-800 dark:focus-within:border-zinc-600 dark:focus-within:ring-white/5"
          )}
          initial={false}
          transition={spring}
        >
          <Row
            compare={null}
            id={`${id}-first`}
            inputRef={firstRef}
            label="New password"
            matched={matches}
            onChange={(event) => {
              setFirst(event.target.value);
              settle(event.target.value, second);
            }}
            onScroll={() => syncScroll(firstRef)}
            placeholder="New password"
            readOnly={merged}
            scroll={scroll}
            value={first}
            visible={visible}
          />
          <motion.span
            animate={{ opacity: merged ? 0 : 1, scaleX: merged ? 0 : 1 }}
            aria-hidden="true"
            className="absolute inset-x-5 h-px origin-left bg-zinc-200 dark:bg-zinc-800"
            initial={false}
            style={{ top: ROW }}
            transition={spring}
          />
          <motion.div
            animate={{ y: merged ? -ROW : 0, opacity: merged ? 0 : 1 }}
            inert={merged}
            initial={false}
            transition={{ ...spring, opacity: { duration: 0.2, delay: 0.1 } }}
          >
            <Row
              compare={first}
              id={`${id}-second`}
              inputRef={secondRef}
              label="Repeat new password"
              matched={matches}
              onChange={(event) => {
                setSecond(event.target.value);
                settle(first, event.target.value);
              }}
              onScroll={() => syncScroll(secondRef)}
              placeholder="Repeat it"
              readOnly={false}
              scroll={scroll}
              value={second}
              visible={visible}
            />
          </motion.div>
          <motion.span
            animate={{ opacity: merged ? 1 : 0, scale: merged ? 1 : 0.8 }}
            aria-hidden="true"
            className="pointer-events-none absolute top-[17px] right-4 flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white"
            initial={false}
            transition={{
              duration: 0.2,
              ease: EASE_OUT,
              delay: merged ? 0.12 : 0,
            }}
          >
            <Check className="size-4" strokeWidth={3} />
          </motion.span>
        </motion.div>
        <motion.div
          animate={{ y: 0, opacity: 1 }}
          className="mt-3 flex items-center justify-between text-[13px]"
          initial={false}
        >
          <p
            aria-live="polite"
            className={cn(
              "transition-colors duration-150",
              wrongAt >= 0 && "text-red-600 dark:text-red-400",
              matches && "text-emerald-700 dark:text-emerald-400",
              wrongAt < 0 && !matches && "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {note}
          </p>
          {merged && (
            <button
              className="relative rounded font-medium text-zinc-900 outline-none after:absolute after:-inset-3 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-100"
              onClick={edit}
              type="button"
            >
              Change
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}

type CellState = "plain" | "same" | "different" | "after";

function stateOf(char: string, i: number, above: string | null, bad: number) {
  if (above === null) {
    return "plain";
  }
  if (bad >= 0 && i > bad) {
    return "after";
  }
  return char === above[i] ? "same" : "different";
}

const CELL_TONES: Record<CellState, string> = {
  plain: "text-zinc-900 dark:text-zinc-50",
  same: "text-emerald-600 dark:text-emerald-400",
  different: "text-red-600 dark:text-red-400",
  after: "text-zinc-300 dark:text-zinc-600",
};

function Row({
  id,
  label,
  value,
  compare,
  matched,
  visible,
  scroll,
  placeholder,
  readOnly,
  inputRef,
  onChange,
  onScroll,
}: {
  id: string;
  label: string;
  value: string;
  /** The row above, or null on the first row. */
  compare: string | null;
  matched: boolean;
  visible: boolean;
  scroll: number;
  placeholder: string;
  readOnly: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onScroll: () => void;
}) {
  const bad =
    compare === null
      ? -1
      : [...value].findIndex((char, i) => char !== compare[i]);
  return (
    <div className="relative" style={{ height: ROW }}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-5 flex select-none items-center whitespace-pre font-mono text-xl"
        style={{ transform: `translateX(${-scroll}px)` }}
      >
        {[...value].map((char, i) => {
          const state = stateOf(char, i, compare, bad);
          return (
            <span
              className={cn(
                "relative inline-flex w-[1ch] justify-center transition-colors duration-150",
                CELL_TONES[matched && compare === null ? "same" : state]
              )}
              key={`cell-${i.toString()}`}
            >
              {/* The link up to the letter it repeats. */}
              {(state === "same" || state === "different") && (
                <motion.span
                  animate={{ scaleY: 1 }}
                  className="absolute bottom-[calc(50%+11px)] h-[33px] w-0.5 origin-bottom rounded-full bg-current opacity-35"
                  initial={{ scaleY: 0.2 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                />
              )}
              {visible ? (
                char
              ) : (
                <span className="size-[9px] rounded-full bg-current" />
              )}
            </span>
          );
        })}
      </div>
      <input
        aria-label={label}
        autoCapitalize="off"
        autoComplete="new-password"
        className="absolute inset-0 h-full w-full bg-transparent px-5 font-mono text-transparent text-xl caret-zinc-900 outline-none selection:bg-emerald-600/20 placeholder:font-sans placeholder:text-[15px] placeholder:text-zinc-500 dark:caret-zinc-50 dark:placeholder:text-zinc-400"
        id={id}
        onChange={onChange}
        onScroll={onScroll}
        placeholder={placeholder}
        readOnly={readOnly}
        ref={inputRef}
        spellCheck={false}
        type={visible ? "text" : "password"}
        value={value}
      />
    </div>
  );
}
