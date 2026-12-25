"use client";

/**
 * @author: @dorianbaffier
 * @description: Radio Group
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { MotionConfig, motion } from "motion/react";
import { type ComponentProps, useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface Audience {
  value: string;
  label: string;
  description: string;
  /** How far the crowd is lit, 0 (just you) to 1 (everyone). */
  reach: number;
}

export interface RadioGroupProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  options?: Audience[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Name of the field in a form. */
  name?: string;
}

const DEMO_OPTIONS: Audience[] = [
  {
    value: "me",
    label: "Only you",
    description: "Nobody else can open it",
    reach: 0,
  },
  {
    value: "team",
    label: "Design team",
    description: "8 people",
    reach: 0.2,
  },
  {
    value: "company",
    label: "Everyone at Northwind",
    description: "64 people",
    reach: 0.55,
  },
  {
    value: "link",
    label: "Anyone with the link",
    description: "Outside the company too",
    reach: 1,
  },
];

const COLS = 23;
const ROWS = 9;
const GAP = 14;
const SPRING = { type: "spring", stiffness: 480, damping: 36 } as const;

/** Dots on a grid, each with its distance from the middle, 0 to 1. */
function crowd() {
  const dots: { x: number; y: number; far: number }[] = [];
  const cx = (COLS - 1) / 2;
  const cy = (ROWS - 1) / 2;
  const max = Math.sqrt(cx * cx + cy * cy);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const dx = col - cx;
      const dy = row - cy;
      dots.push({
        x: col * GAP + GAP / 2,
        y: row * GAP + GAP / 2,
        far: Math.round((Math.sqrt(dx * dx + dy * dy) / max) * 1000) / 1000,
      });
    }
  }
  return dots;
}

/**
 * Who can see this. You are the dot in the middle, and each choice lights the
 * crowd around you as far as it reaches.
 */
export default function RadioGroup({
  label = "Who can see this page",
  options = DEMO_OPTIONS,
  value: controlled,
  defaultValue = "team",
  onValueChange,
  name,
  className,
  ...props
}: RadioGroupProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const dots = useMemo(crowd, []);
  const reach = options.find((o) => o.value === value)?.reach ?? 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[380px] overflow-hidden rounded-[28px] bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
          className
        )}
      >
        <svg
          aria-hidden="true"
          className="block w-full border-black/[0.06] border-b dark:border-white/[0.08]"
          viewBox={`-14 -12 ${COLS * GAP + 28} ${ROWS * GAP + 24}`}
        >
          {dots.map((dot) => {
            const me = dot.far === 0;
            const on = dot.far <= reach;
            return (
              <circle
                className={cn(
                  "transition-[fill,scale] duration-300 ease-out [transform-box:fill-box] [transform-origin:center] motion-reduce:transition-none",
                  me && "fill-zinc-900 dark:fill-white",
                  !me && on && "fill-green-600 dark:fill-green-400",
                  !(me || on) && "fill-zinc-200 dark:fill-zinc-700"
                )}
                cx={dot.x}
                cy={dot.y}
                key={`${dot.x}-${dot.y}`}
                r={me ? 5 : 3}
                style={{
                  scale: me || on ? 1 : 0.6,
                  transitionDelay: `${Math.round((on ? dot.far : Math.max(0, 1 - dot.far)) * 260)}ms`,
                }}
              />
            );
          })}
        </svg>
        <div className="p-2">
          <p
            className="px-4 pt-3 pb-1.5 font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50"
            id={id}
          >
            {label}
          </p>
          <BaseRadioGroup
            aria-labelledby={id}
            name={name}
            onValueChange={(next) => {
              setInner(next as string);
              onValueChange?.(next as string);
            }}
            value={value}
          >
            {options.map((option) => (
              // biome-ignore lint/a11y/noLabelWithoutControl: the radio is inside
              <label
                className="group/row flex h-14 cursor-pointer select-none items-center gap-3.5 rounded-[20px] px-4 transition-colors duration-150 hover:bg-zinc-50 dark:hover:bg-white/[0.04]"
                key={option.value}
              >
                <Radio.Root
                  className="relative flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none ring-[1.5px] ring-zinc-400 ring-inset transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-green-600 focus-visible:outline-solid focus-visible:outline-offset-2 group-hover/row:ring-zinc-600 data-checked:ring-green-600 dark:ring-zinc-500 dark:data-checked:ring-green-400 dark:group-hover/row:ring-zinc-300 dark:focus-visible:outline-green-400"
                  value={option.value}
                >
                  {/* One dot for the whole group: it travels to the row. */}
                  {option.value === value ? (
                    <motion.span
                      className="size-2.5 rounded-full bg-green-600 dark:bg-green-400"
                      layoutId={`${id}-dot`}
                      transition={SPRING}
                    />
                  ) : null}
                </Radio.Root>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-[15px] text-zinc-900 leading-5 dark:text-zinc-50">
                    {option.label}
                  </span>
                  <span className="block truncate text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
                    {option.description}
                  </span>
                </span>
              </label>
            ))}
          </BaseRadioGroup>
        </div>
      </div>
    </MotionConfig>
  );
}
