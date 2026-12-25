"use client";

import { Check } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Lids on a 32 x 32 grid: same number of points, so the path can morph. */
const LID_OPEN = "M3 16C7 8.500 11.500 6 16 6C20.500 6 25 8.500 29 16";
const LID_SHUT = "M3 16C7 20.500 11.500 22 16 22C20.500 22 25 20.500 29 16";
const LASHES = [
  "M8.500 20.700L6.500 24",
  "M16 22.300V26.200",
  "M23.500 20.700L25.500 24",
];

export interface PasswordRule {
  /** What to do, said as the next step: "Add a number". */
  hint: string;
  test: (value: string) => boolean;
}

const HAS_CASE = /(?=.*[a-z])(?=.*[A-Z])/;
const HAS_NUMBER = /\d/;
const HAS_SYMBOL = /[^\w\s]/;

const RULES: PasswordRule[] = [
  { hint: "Use at least 10 characters", test: (v) => v.length >= 10 },
  { hint: "Mix upper and lower case", test: (v) => HAS_CASE.test(v) },
  { hint: "Add a number", test: (v) => HAS_NUMBER.test(v) },
  { hint: "Add a symbol", test: (v) => HAS_SYMBOL.test(v) },
];

export interface PasswordInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  defaultValue?: string;
  rules?: PasswordRule[];
  onValueChange?: (value: string) => void;
}

/**
 * A password field with an eye that means it: shut while the password is
 * hidden, open and following the caret while it shows.
 */
export default function PasswordInput({
  label = "Create a password",
  defaultValue = "Matcha-sunday",
  rules = RULES,
  onValueChange,
  className,
  ...props
}: PasswordInputProps) {
  const [value, setValue] = useState(defaultValue);
  const [visible, setVisible] = useState(false);
  const [scroll, setScroll] = useState(0);
  const [focused, setFocused] = useState(false);
  const [caret, setCaret] = useState(defaultValue.length);
  const reduceMotion = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);
  const eyeRef = useRef<HTMLButtonElement>(null);
  const cellRef = useRef<HTMLSpanElement>(null);
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const spring = { stiffness: 320, damping: 26 };
  const irisX = useSpring(lookX, spring);
  const irisY = useSpring(lookY, spring);
  const id = useId();

  const next = rules.find((rule) => !rule.test(value));
  const passed = rules.filter((rule) => rule.test(value)).length;

  // The iris points at the caret: far left when you start, close as you fill.
  useLayoutEffect(() => {
    const input = inputRef.current;
    const eye = eyeRef.current;
    const cell = cellRef.current;
    if (!(input && eye && cell)) {
      return;
    }
    if (!focused) {
      lookX.set(0);
      lookY.set(0);
      return;
    }
    const box = input.getBoundingClientRect();
    const target = eye.getBoundingClientRect();
    const at = box.left + 16 + caret * cell.offsetWidth - input.scrollLeft;
    const away = target.left + target.width / 2 - at;
    lookX.set(-Math.min(5, 1.5 + away / 50));
    lookY.set(1);
  }, [caret, focused, lookX, lookY]);

  useEffect(() => {
    if (reduceMotion) {
      irisX.jump(lookX.get());
      irisY.jump(lookY.get());
    }
  });

  const sync = () => {
    const input = inputRef.current;
    if (input) {
      setScroll(input.scrollLeft);
      setCaret(input.selectionEnd ?? input.value.length);
    }
  };

  const toggle = () => {
    const input = inputRef.current;
    const at = input?.selectionEnd ?? value.length;
    setVisible(!visible);
    // Swapping the input's type drops the caret in some browsers.
    requestAnimationFrame(() => {
      if (document.activeElement === input) {
        input?.setSelectionRange(at, at);
      }
      sync();
    });
  };

  const lid = { duration: reduceMotion ? 0 : 0.22, ease: EASE_OUT };

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <label
        className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
        htmlFor={id}
      >
        {label}
      </label>
      <div
        className={cn(
          "relative mt-2.5 flex h-16 items-center rounded-[20px] border bg-white transition-[border-color,box-shadow] duration-150 dark:bg-zinc-900",
          focused
            ? "border-zinc-400 ring-4 ring-zinc-900/5 dark:border-zinc-600 dark:ring-white/5"
            : "border-zinc-200 dark:border-zinc-800"
        )}
      >
        <div className="relative h-full min-w-0 flex-1 overflow-hidden">
          {/* What you see: dots that turn into letters, starting by the eye. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-4 flex items-center whitespace-pre font-mono text-[19px] text-zinc-900 dark:text-zinc-50"
            style={{ transform: `translateX(${-scroll}px)` }}
          >
            <span className="absolute opacity-0" ref={cellRef}>
              0
            </span>
            {[...value].map((char, i) => (
              <Glyph
                char={char}
                delay={reduceMotion ? 0 : (value.length - 1 - i) * 0.018}
                key={`char-${i.toString()}`}
                still={reduceMotion}
                visible={visible}
              />
            ))}
          </div>
          <input
            aria-describedby={`${id}-hint`}
            autoCapitalize="off"
            autoComplete="new-password"
            className="absolute inset-0 h-full w-full bg-transparent px-4 font-mono text-[19px] text-transparent caret-orange-600 outline-none selection:bg-orange-600/20 placeholder:text-zinc-400 dark:caret-orange-500 dark:placeholder:text-zinc-500"
            id={id}
            onBlur={() => setFocused(false)}
            onChange={(event) => {
              setValue(event.target.value);
              onValueChange?.(event.target.value);
              sync();
            }}
            onFocus={() => setFocused(true)}
            onScroll={sync}
            onSelect={sync}
            placeholder="Password"
            ref={inputRef}
            spellCheck={false}
            type={visible ? "text" : "password"}
            value={value}
          />
        </div>
        <button
          aria-label="Show password"
          aria-pressed={visible}
          className={cn(
            "mr-2 flex size-12 shrink-0 items-center justify-center rounded-[14px] outline-none transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-800",
            visible
              ? "text-zinc-900 dark:text-zinc-50"
              : "text-zinc-500 dark:text-zinc-400"
          )}
          onClick={toggle}
          onMouseDown={(event) => event.preventDefault()}
          ref={eyeRef}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-8"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 32 32"
          >
            <title>Eye</title>
            <defs>
              <clipPath id={`${id}-eye`}>
                <motion.path
                  animate={{
                    d: `${visible ? LID_OPEN : LID_SHUT}C25 23.500 20.500 26 16 26C11.500 26 7 23.500 3 16Z`,
                  }}
                  initial={false}
                  transition={lid}
                />
              </clipPath>
            </defs>
            <motion.g
              animate={{ opacity: visible ? 1 : 0 }}
              clipPath={`url(#${id}-eye)`}
              initial={false}
              transition={lid}
            >
              <motion.g style={{ x: irisX, y: irisY }}>
                <circle
                  className="fill-orange-600 dark:fill-orange-500"
                  cx="16"
                  cy="16"
                  r="5.500"
                  stroke="none"
                />
                <circle
                  className="fill-zinc-950"
                  cx="16"
                  cy="16"
                  r="2.600"
                  stroke="none"
                />
                <circle
                  cx="17.800"
                  cy="14.200"
                  fill="white"
                  r="1.100"
                  stroke="none"
                />
              </motion.g>
            </motion.g>
            <motion.path
              animate={{ d: visible ? LID_OPEN : LID_SHUT }}
              initial={false}
              transition={lid}
            />
            <motion.path
              animate={{ opacity: visible ? 1 : 0 }}
              d="M3 16C7 23.500 11.500 26 16 26C20.500 26 25 23.500 29 16"
              initial={false}
              transition={lid}
            />
            {LASHES.map((d) => (
              <motion.path
                animate={{ opacity: visible ? 0 : 1 }}
                d={d}
                initial={false}
                key={d}
                transition={lid}
              />
            ))}
          </svg>
        </button>
      </div>

      {/* One step at a time, never the whole checklist. */}
      <div
        className="mt-3 flex h-5 items-center justify-between text-[13px]"
        id={`${id}-hint`}
      >
        <div aria-live="polite" className="relative h-5 flex-1">
          <AnimatePresence initial={false}>
            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "absolute inset-0 flex items-center gap-1.5",
                next
                  ? "text-zinc-600 dark:text-zinc-400"
                  : "font-medium text-emerald-700 dark:text-emerald-400"
              )}
              exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
              key={next?.hint ?? "done"}
              transition={{ duration: 0.18, ease: EASE_OUT }}
            >
              {!next && (
                <Check aria-hidden className="size-4" strokeWidth={2.5} />
              )}
              {next?.hint ?? "Strong password"}
            </motion.p>
          </AnimatePresence>
        </div>
        <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
          {passed} of {rules.length}
        </span>
      </div>
    </div>
  );
}

function Glyph({
  char,
  visible,
  delay,
  still,
}: {
  char: string;
  visible: boolean;
  delay: number;
  still: boolean;
}) {
  const move = { duration: still ? 0 : 0.18, ease: EASE_OUT, delay };
  return (
    <span className="relative inline-flex w-[1ch] justify-center">
      <motion.span
        animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 5 }}
        initial={false}
        transition={move}
      >
        {char}
      </motion.span>
      <motion.span
        animate={{ opacity: visible ? 0 : 1, scale: visible ? 0.4 : 1 }}
        className="absolute top-1/2 -mt-1 size-2 rounded-full bg-current"
        initial={false}
        transition={move}
      />
    </span>
  );
}
