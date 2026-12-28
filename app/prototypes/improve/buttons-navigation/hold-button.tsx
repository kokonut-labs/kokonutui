"use client";

/**
 * @author: @dorianbaffier
 * @description: Hold Button
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * Press and hold to confirm. A solid fill crosses the button and the label
 * turns white where it passes. Let go early and it drains back.
 */

import {
  ArchiveIcon,
  BanIcon,
  LogOutIcon,
  type LucideIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type HoldButtonVariant = "red" | "green" | "blue" | "orange" | "grey";

const VARIANTS: Record<
  HoldButtonVariant,
  {
    icon: LucideIcon;
    label: string;
    completeLabel: string;
    /** The resting button. */
    rest: string;
    /** What crosses it, with the text drawn on top. */
    fill: string;
    ring: string;
  }
> = {
  red: {
    icon: Trash2Icon,
    label: "Hold to delete",
    completeLabel: "Deleted",
    rest: "bg-red-100 text-red-800 hover:bg-red-200/70 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/20",
    fill: "bg-red-600 text-white",
    ring: "focus-visible:ring-red-500",
  },
  green: {
    icon: ArchiveIcon,
    label: "Hold to archive",
    completeLabel: "Archived",
    rest: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/20",
    fill: "bg-emerald-700 text-white",
    ring: "focus-visible:ring-emerald-500",
  },
  blue: {
    icon: SendIcon,
    label: "Hold to send",
    completeLabel: "Sent",
    rest: "bg-blue-100 text-blue-800 hover:bg-blue-200/70 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/20",
    fill: "bg-blue-600 text-white",
    ring: "focus-visible:ring-blue-500",
  },
  orange: {
    icon: LogOutIcon,
    label: "Hold to sign out",
    completeLabel: "Signed out",
    rest: "bg-orange-100 text-orange-800 hover:bg-orange-200/70 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/20",
    fill: "bg-orange-700 text-white",
    ring: "focus-visible:ring-orange-500",
  },
  grey: {
    icon: BanIcon,
    label: "Hold to block",
    completeLabel: "Blocked",
    rest: "bg-zinc-100 text-zinc-800 hover:bg-zinc-200/70 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/15",
    fill: "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
    ring: "focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
  },
};

export interface HoldButtonProps
  extends Omit<ComponentProps<"button">, "children"> {
  variant?: HoldButtonVariant;
  /** Idle label. Defaults to a verb that matches the variant. */
  children?: ReactNode;
  /** How long (ms) the button has to be held. */
  holdDuration?: number;
  /** Label once the hold completes. */
  completeLabel?: ReactNode;
  /** How long (ms) the complete state shows before resetting. 0 keeps it. */
  resetAfter?: number;
  /** Written with the hold, from 0 to 1, so the thing being acted on can follow. */
  progress?: MotionValue<number>;
  /**
   * Called once the button has been held for the full `holdDuration`.
   * A short click or an early release never calls it.
   */
  onHoldComplete?: () => void;
}

type Phase = "idle" | "holding" | "complete";

const HOLD_KEYS = new Set([" ", "Enter"]);
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Time (ms) a full fill takes to drain after an early release. */
const DRAIN_MS = 400;

function DrawnCheck() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 16 16">
      <motion.path
        animate={{ pathLength: 1 }}
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        transition={{ duration: 0.3, delay: 0.08, ease: EASE_OUT }}
      />
    </svg>
  );
}

const FACE =
  "flex items-center justify-center gap-2 whitespace-nowrap rounded-[inherit] px-4";

export default function HoldButton({
  className,
  variant = "red",
  holdDuration = 1200,
  completeLabel,
  resetAfter = 1800,
  progress: progressProp,
  onHoldComplete,
  children,
  disabled,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: HoldButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const ownProgress = useMotionValue(0);
  const progress = progressProp ?? ownProgress;
  const animationRef = useRef<AnimationPlaybackControls | null>(null);
  const resetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useReducedMotion();
  const clipPath = useTransform(
    progress,
    (p) => `inset(0 ${(1 - p) * 100}% 0 0)`
  );

  const look = VARIANTS[variant];
  const Icon = look.icon;
  const doneLabel = completeLabel ?? look.completeLabel;
  const label = children ?? look.label;

  useEffect(
    () => () => {
      animationRef.current?.stop();
      if (resetRef.current) {
        clearTimeout(resetRef.current);
      }
    },
    []
  );

  const goTo = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const drain = () => {
    animationRef.current?.stop();
    animationRef.current = animate(progress, 0, {
      duration: reduceMotion ? 0 : (progress.get() * DRAIN_MS) / 1000,
      ease: EASE_OUT,
    });
  };

  const complete = () => {
    goTo("complete");
    if (resetAfter > 0) {
      resetRef.current = setTimeout(() => {
        goTo("idle");
        drain();
      }, resetAfter);
    }
    onHoldComplete?.();
  };

  const startHold = () => {
    if (phaseRef.current !== "idle" || disabled) {
      return;
    }
    goTo("holding");
    animationRef.current?.stop();
    // Picks up from wherever a previous drain left the fill.
    animationRef.current = animate(progress, 1, {
      duration: ((1 - progress.get()) * holdDuration) / 1000,
      ease: "linear",
      onComplete: () => {
        if (phaseRef.current === "holding") {
          complete();
        }
      },
    });
  };

  const endHold = () => {
    if (phaseRef.current === "holding") {
      goTo("idle");
      drain();
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.button !== 0) {
      return;
    }
    // Touch pointers are captured implicitly, which would keep the hold
    // going after the finger slides off. Release so pointerleave cancels it.
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    startHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (HOLD_KEYS.has(e.key)) {
      // Stops Enter from firing click and Space from scrolling.
      e.preventDefault();
      if (!e.repeat) {
        startHold();
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Outside the button, so it isn't read twice as part of its name. */}
      <span aria-live="polite" className="sr-only">
        {phase === "complete" ? doneLabel : ""}
      </span>
      <button
        type="button"
        {...props}
        aria-disabled={phase === "complete" || undefined}
        className={cn(
          "relative inline-flex h-10 shrink-0 touch-none select-none rounded-xl font-medium text-sm outline-none transition-colors duration-150 ease-out [-webkit-touch-callout:none]",
          "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900",
          "disabled:pointer-events-none disabled:opacity-50",
          look.rest,
          look.ring,
          className
        )}
        data-phase={phase}
        disabled={disabled}
        onBlur={(e) => {
          onBlur?.(e);
          endHold();
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          if (HOLD_KEYS.has(e.key)) {
            endHold();
          }
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          endHold();
        }}
        onPointerDown={handlePointerDown}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          endHold();
        }}
        onPointerUp={(e) => {
          onPointerUp?.(e);
          endHold();
        }}
      >
        <span className={cn(FACE, "w-full")}>
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </span>
        {/* The same face in solid colour, uncovered from the left. */}
        <motion.span
          aria-hidden="true"
          className={cn(FACE, "absolute inset-0 overflow-hidden", look.fill)}
          style={{ clipPath }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2"
              exit={{ opacity: 0, y: -12 }}
              initial={{ opacity: 0, y: 12 }}
              key={phase === "complete" ? "done" : "ask"}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              {phase === "complete" ? (
                <DrawnCheck />
              ) : (
                <Icon aria-hidden="true" className="size-4" />
              )}
              {phase === "complete" ? doneLabel : label}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </button>
    </MotionConfig>
  );
}
