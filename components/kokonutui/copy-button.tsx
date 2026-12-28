"use client";

/**
 * @author: @dorianbaffier
 * @description: Copy Button
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** How long the wave takes to cross the text, however long the text is. */
const WAVE = 340;
const STEP = 18;
const HOLD = 1800;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

type State = "idle" | "copied" | "failed";

/**
 * Two sheets. Copying slides the front one onto the back one, and the check
 * is drawn on the sheet that is left.
 */
function Sheets({ state, delay }: { state: State; delay: number }) {
  const landed = state !== "idle";
  const move = {
    transitionDelay: landed ? `${delay}ms` : "0ms",
  };
  const draw = {
    transitionDelay: landed ? `${delay + 90}ms` : "0ms",
  };
  const stroke =
    "transition-[stroke-dashoffset,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity";
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-[18px] shrink-0 overflow-visible transition-colors duration-200",
        state === "idle" &&
          "text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200",
        state === "copied" && "text-emerald-600 dark:text-emerald-400",
        state === "failed" && "text-rose-600 dark:text-rose-400"
      )}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      style={move}
      viewBox="0 0 24 24"
    >
      <path
        className={cn("transition-opacity duration-150", landed && "opacity-0")}
        d="M5 16a2.5 2.5 0 0 1-2.5-2.5v-8A3 3 0 0 1 5.5 2.5h8A2.5 2.5 0 0 1 16 5"
        style={move}
      />
      <rect
        className={cn(
          "origin-center transition-[translate,scale] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          landed && "-translate-x-[3px] -translate-y-[3px] scale-[1.36]"
        )}
        height="13.5"
        rx="3.5"
        strokeWidth={1.5}
        style={{ ...move, transformBox: "fill-box" }}
        vectorEffect="non-scaling-stroke"
        width="13.5"
        x="8.25"
        y="8.25"
      />
      <path
        className={cn(stroke, state !== "copied" && "opacity-0")}
        d="m7.8 12.4 2.9 2.9 5.4-6.1"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={state === "copied" ? 0 : 1}
        style={draw}
      />
      <path
        className={cn(
          "transition-opacity duration-150",
          state !== "failed" && "opacity-0"
        )}
        d="m9 9 6 6m0-6-6 6"
        style={draw}
      />
    </svg>
  );
}

export interface CopyButtonProps
  extends Omit<ComponentProps<"button">, "children" | "value"> {
  /** What goes to the clipboard. Shown on the button unless `label` is set. */
  value?: string;
  /** Words to show in place of the value. */
  label?: string;
  /** Shows only the icon. */
  iconOnly?: boolean;
  onCopied?: (value: string) => void;
}

export default function CopyButton({
  value = "nori.app/join/k7f2-mira",
  label,
  iconOnly = false,
  onCopied,
  onClick,
  className,
  ...props
}: CopyButtonProps) {
  const [state, setState] = useState<State>("idle");
  const letters = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const text = Array.from(label ?? value);
  const step = Math.min(STEP, WAVE / text.length);
  const crossing = iconOnly ? 0 : step * text.length;

  const settle = (next: State) => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), crossing + HOLD);
  };

  const hop = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    for (const [i, letter] of [
      ...(letters.current?.children ?? []),
    ].entries()) {
      // Copying again while the wave is still running lets it finish.
      if (letter.getAnimations().some((run) => run.id === "hop")) {
        return;
      }
      letter.animate(
        [
          { translate: "0 0", easing: EASE },
          { translate: "0 -4px", offset: 0.35, easing: "ease-in-out" },
          { translate: "0 0" },
        ],
        { id: "hop", duration: 320, delay: i * step }
      );
    }
  };

  const copy = async (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      settle("copied");
      hop();
      onCopied?.(value);
    } catch {
      settle("failed");
    }
  };

  return (
    <>
      <button
        aria-label={label ?? `Copy ${value}`}
        className={cn(
          "group relative inline-flex h-11 max-w-full select-none items-center gap-3 rounded-[14px] bg-white pr-3.5 pl-4 font-medium text-[15px] text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)] dark:focus-visible:ring-zinc-500 dark:hover:bg-zinc-800",
          iconOnly && "size-11 justify-center p-0",
          className
        )}
        onClick={copy}
        type="button"
        {...props}
      >
        {!iconOnly && (
          <span
            aria-hidden="true"
            className="-my-1.5 truncate whitespace-pre py-1.5"
            ref={letters}
          >
            {text.map((letter, i) => (
              <span
                className={cn(
                  "inline-block transition-colors",
                  state === "copied"
                    ? "text-emerald-700 duration-100 dark:text-emerald-400"
                    : "duration-300"
                )}
                // biome-ignore lint/suspicious/noArrayIndexKey: letters never reorder
                key={i}
                style={{
                  transitionDelay: state === "copied" ? `${i * step}ms` : "0ms",
                }}
              >
                {letter}
              </span>
            ))}
          </span>
        )}
        <Sheets delay={Math.max(0, crossing - 60)} state={state} />
      </button>
      <span aria-live="polite" className="sr-only">
        {state === "copied" && "Copied"}
        {state === "failed" && "Couldn’t copy"}
      </span>
    </>
  );
}
