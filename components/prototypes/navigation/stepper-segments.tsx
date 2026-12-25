"use client";

import {
  Coffee,
  CupSoda,
  type LucideIcon,
  MapPin,
  Sparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentProps, useState } from "react";
import { cn } from "@/lib/utils";

export interface SegmentStep {
  id: string;
  title: string;
  icon: LucideIcon;
  /** One line under the title while the step is open. */
  hint?: string;
}

export interface StepperSegmentsProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  steps?: SegmentStep[];
  /** The current step, from 0. Equal to `steps.length` when all are done. */
  value?: number;
  defaultValue?: number;
  /** Called when another reachable step is pressed. */
  onValueChange?: (index: number) => void;
  /** How much of the current step is filled in, from 0 to 1. */
  progress?: number;
}

const DEFAULT_STEPS: SegmentStep[] = [
  {
    id: "drink",
    title: "Drink",
    hint: "Pick a coffee and a milk",
    icon: Coffee,
  },
  { id: "size", title: "Size", hint: "Cup and temperature", icon: CupSoda },
  { id: "extras", title: "Extras", hint: "Shots and syrups", icon: Sparkles },
  { id: "pickup", title: "Pickup", hint: "Where and when", icon: MapPin },
];

const SLIDE = { type: "spring", stiffness: 320, damping: 34 } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * A stepper made of tiles. The current step opens to show its name and fills
 * as you answer; once full it closes down to a check and hands the room to
 * the next one.
 */
export default function StepperSegments({
  steps = DEFAULT_STEPS,
  value,
  defaultValue = 0,
  onValueChange,
  progress = 0,
  className,
  ...props
}: StepperSegmentsProps) {
  const [inner, setInner] = useState(defaultValue);
  const index = value ?? inner;
  const reduced = useReducedMotion();
  const slide = reduced ? { duration: 0 } : SLIDE;

  return (
    <div {...props} className={cn("@container w-full", className)}>
      <ol className="flex @sm:h-16 h-14 gap-1.5">
        {steps.map((step, i) => {
          const done = i < index;
          const current = i === index;
          const shown = Math.min(Math.max(progress, 0), 1);
          let filled = 0;
          if (done) {
            filled = 1;
          } else if (current) {
            filled = shown;
          }
          return (
            <motion.li
              animate={{ flexGrow: current ? 1 : 0 }}
              aria-current={current ? "step" : undefined}
              className="relative min-w-0 shrink @sm:basis-16 basis-14"
              initial={false}
              key={step.id}
              transition={slide}
            >
              <button
                aria-label={done ? `${step.title}, done, edit` : undefined}
                className={cn(
                  "group relative block size-full overflow-hidden rounded-[20px] text-left outline-none transition-[background-color] duration-200",
                  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950",
                  current && "bg-emerald-100 dark:bg-emerald-500/15",
                  done && "bg-emerald-100 dark:bg-emerald-500/15",
                  !(current || done) && "bg-zinc-100 dark:bg-zinc-900"
                )}
                disabled={!done}
                onClick={() => {
                  setInner(i);
                  onValueChange?.(i);
                }}
                type="button"
              >
                <motion.span
                  animate={{ x: `${(filled - 1) * 100}%` }}
                  aria-hidden
                  className={cn(
                    "absolute inset-0 transition-colors duration-300",
                    done
                      ? "bg-emerald-700 group-hover:bg-emerald-800 dark:bg-emerald-600 dark:group-hover:bg-emerald-500"
                      : "bg-emerald-300/60 dark:bg-emerald-500/30"
                  )}
                  initial={false}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.35, ease: EASE_OUT }
                  }
                />
                <span className="absolute top-0 left-0 flex @sm:size-16 size-14 items-center justify-center">
                  <motion.span
                    animate={{ opacity: done ? 0 : 1 }}
                    className={cn(
                      "transition-colors duration-200",
                      current
                        ? "text-emerald-950 dark:text-emerald-100"
                        : "text-zinc-500 dark:text-zinc-400"
                    )}
                    initial={false}
                    transition={{ duration: 0.15 }}
                  >
                    <step.icon
                      aria-hidden
                      className="size-5"
                      strokeWidth={1.75}
                    />
                  </motion.span>
                  <svg
                    aria-hidden="true"
                    className="absolute size-6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.25"
                    viewBox="0 0 24 24"
                  >
                    <motion.path
                      animate={{
                        pathLength: done ? 1 : 0,
                        opacity: done ? 1 : 0,
                      }}
                      className="stroke-white"
                      d="M5.5 12.5 10 17 18.5 7.5"
                      initial={false}
                      transition={{
                        pathLength: {
                          duration: 0.3,
                          ease: EASE_OUT,
                          delay: done && !reduced ? 0.15 : 0,
                        },
                        opacity: { duration: 0.01, delay: done ? 0.15 : 0 },
                      }}
                    />
                  </svg>
                </span>
                <motion.span
                  animate={{ opacity: current ? 1 : 0 }}
                  className="absolute inset-y-0 @sm:right-4 right-2 @sm:left-[58px] left-12 flex flex-col justify-center"
                  initial={false}
                  transition={{
                    duration: current ? 0.22 : 0.1,
                    delay: current && !reduced ? 0.12 : 0,
                  }}
                >
                  <span className="truncate font-semibold text-[14px] text-emerald-950 leading-5 dark:text-emerald-50">
                    {step.title}
                  </span>
                  <span className="@sm:block hidden truncate text-[12px] text-emerald-900/80 leading-4 dark:text-emerald-100/70">
                    {step.hint}
                  </span>
                </motion.span>
                <span className="sr-only">
                  {current ? `${Math.round(shown * 100)}% filled in` : null}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
