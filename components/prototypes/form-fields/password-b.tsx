"use client";

import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** Letters on each side of the pointer that show. */
const REACH = 1.9;
const AWAY = -99;

export interface PasswordInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/**
 * Check a password without showing it to the room: slide over the dots and
 * only the letters under your finger open up.
 */
export default function PasswordInput({
  label = "Password",
  defaultValue = "correct-horse-42",
  onValueChange,
  className,
  ...props
}: PasswordInputProps) {
  const [value, setValue] = useState(defaultValue);
  const [visible, setVisible] = useState(false);
  const [scroll, setScroll] = useState(0);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cellRef = useRef<HTMLSpanElement>(null);
  const at = useMotionValue(AWAY);
  const open = useMotionValue(0);
  const amount = useSpring(open, { stiffness: 420, damping: 38 });
  const id = useId();

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const cell = cellRef.current?.offsetWidth ?? 1;
    at.set((event.clientX - box.left - 20 + scroll) / cell - 0.5);
    open.set(1);
  };
  const leave = () => open.set(0);

  const sync = () => setScroll(inputRef.current?.scrollLeft ?? 0);

  // The keyboard's way in: the letters around the caret, while you arrow.
  const peekAtCaret = () => {
    const input = inputRef.current;
    if (input) {
      at.set((input.selectionEnd ?? 0) - 0.5);
      open.set(1);
    }
  };

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <div className="flex items-baseline justify-between">
        <label
          className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
          htmlFor={id}
        >
          {label}
        </label>
        <button
          aria-pressed={visible}
          className="relative rounded font-medium text-[13px] text-zinc-600 outline-none transition-colors duration-150 after:absolute after:-inset-3 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
          onClick={() => setVisible(!visible)}
          type="button"
        >
          {visible ? "Hide all" : "Show all"}
        </button>
      </div>
      <div
        className={cn(
          "relative mt-2.5 h-[72px] touch-pan-y overflow-hidden rounded-[22px] border bg-white transition-[border-color,box-shadow] duration-150 dark:bg-zinc-900",
          focused
            ? "border-zinc-400 ring-4 ring-zinc-900/5 dark:border-zinc-600 dark:ring-white/5"
            : "border-zinc-200 dark:border-zinc-800"
        )}
        onPointerCancel={leave}
        onPointerDown={track}
        onPointerLeave={leave}
        onPointerMove={track}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") {
            leave();
          }
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-5 flex select-none items-center whitespace-pre font-mono text-[22px] text-zinc-900 dark:text-zinc-50"
          style={{ transform: `translateX(${-scroll}px)` }}
        >
          <span className="absolute opacity-0" ref={cellRef}>
            0
          </span>
          {[...value].map((char, i) => (
            <Letter
              amount={amount}
              at={at}
              char={char}
              index={i}
              key={`char-${i.toString()}`}
              visible={visible}
            />
          ))}
        </div>
        <input
          autoCapitalize="off"
          autoComplete="current-password"
          className="absolute inset-0 h-full w-full bg-transparent px-5 font-mono text-[22px] text-transparent caret-sky-600 outline-none selection:bg-sky-600/20 placeholder:text-zinc-400 dark:caret-sky-400 dark:placeholder:text-zinc-500"
          id={id}
          onBlur={() => {
            setFocused(false);
            leave();
          }}
          onChange={(event) => {
            setValue(event.target.value);
            onValueChange?.(event.target.value);
            leave();
            sync();
          }}
          onFocus={() => setFocused(true)}
          onKeyUp={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              peekAtCaret();
            }
          }}
          onScroll={sync}
          placeholder="Password"
          ref={inputRef}
          spellCheck={false}
          type={visible ? "text" : "password"}
          value={value}
        />
      </div>
      <p className="mt-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        Slide across to check it, a few letters at a time
      </p>
    </div>
  );
}

function Letter({
  char,
  index,
  at,
  amount,
  visible,
}: {
  char: string;
  index: number;
  at: MotionValue<number>;
  amount: MotionValue<number>;
  visible: boolean;
}) {
  const reduceMotion = useReducedMotion();
  // 1 right under the pointer, 0 once it's out of reach.
  const near = useTransform([at, amount], ([a, o]: number[]) => {
    const distance = Math.abs(index - a) / REACH;
    return distance >= 1 ? 0 : o * Math.cos((distance * Math.PI) / 2);
  });
  const lift = useTransform(near, (n) => (reduceMotion ? 0 : -n * 7));
  const scale = useTransform(near, (n) => (reduceMotion ? 1 : 1 + n * 0.45));
  const letter = useTransform(near, (n) => Math.min(1, n * 1.8));
  const dot = useTransform(near, (n) => Math.max(0, 1 - n * 2.4));
  const dotScale = useTransform(near, (n) => 1 + n * 0.6);

  return (
    <span className="relative inline-flex w-[1ch] justify-center">
      <motion.span
        className="font-medium text-sky-700 dark:text-sky-300"
        style={{ opacity: visible ? 0 : letter, y: lift, scale }}
      >
        {char}
      </motion.span>
      {visible && <span className="absolute inset-0 text-center">{char}</span>}
      <motion.span
        className="absolute top-1/2 -mt-[5px] size-2.5 rounded-full bg-current"
        style={{ opacity: visible ? 0 : dot, scale: dotScale }}
      />
    </span>
  );
}
