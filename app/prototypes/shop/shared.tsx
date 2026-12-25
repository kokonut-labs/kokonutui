"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60";

export interface Plan {
  id: string;
  name: string;
  line: string;
  monthly: number;
  /** Price of one month when paid by the year. */
  yearly: number;
  features: string[];
  action: string;
}

export const PLANS: Plan[] = [
  {
    id: "solo",
    name: "Solo",
    line: "For your own projects.",
    monthly: 0,
    yearly: 0,
    features: ["3 projects", "1 GB of files", "Share by link"],
    action: "Start free",
  },
  {
    id: "studio",
    name: "Studio",
    line: "For people who do this for a living.",
    monthly: 18,
    yearly: 15,
    features: [
      "Unlimited projects",
      "100 GB of files",
      "Your own domain",
      "Client comments",
    ],
    action: "Choose Studio",
  },
  {
    id: "agency",
    name: "Agency",
    line: "For a team with many clients.",
    monthly: 54,
    yearly: 45,
    features: [
      "Everything in Studio",
      "10 people included",
      "Roles and approvals",
      "Same-day support",
    ],
    action: "Choose Agency",
  },
];

/** Only the characters that changed roll: up when it grows, down when not. */
export function Rolling({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const [last, setLast] = useState(value);
  const [direction, setDirection] = useState(1);
  if (last !== value) {
    setDirection(value > last ? 1 : -1);
    setLast(value);
  }
  const text = `$${value}`;
  const chars = [...text];
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((char, i) => {
        const column = chars.length - i;
        return (
          <span
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            key={column}
          >
            <AnimatePresence
              custom={direction}
              initial={false}
              mode="popLayout"
            >
              <motion.span
                animate="shown"
                className="inline-block"
                custom={direction}
                exit="out"
                initial="in"
                key={char}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                variants={{
                  in: (d: number) => ({ y: `${d * 70}%`, opacity: 0 }),
                  shown: { y: "0%", opacity: 1 },
                  out: (d: number) => ({ y: `${d * -70}%`, opacity: 0 }),
                }}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/** Monthly or yearly, as two radio pills with a thumb that slides. */
export function Billing({
  id,
  yearly,
  onChange,
}: {
  id: string;
  yearly: boolean;
  onChange: (yearly: boolean) => void;
}) {
  return (
    <fieldset className="mx-auto flex w-fit rounded-full bg-zinc-100 p-1 dark:bg-white/[0.07]">
      <legend className="sr-only">Billing</legend>
      {[false, true].map((option) => (
        <label
          className={cn(
            "relative flex h-9 cursor-pointer items-center rounded-full px-4 font-medium text-[14px] transition-colors duration-200 has-focus-visible:ring-2 has-focus-visible:ring-zinc-900/50 dark:has-focus-visible:ring-white/60",
            yearly === option
              ? "text-zinc-900 dark:text-white"
              : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          )}
          key={String(option)}
        >
          <input
            checked={yearly === option}
            className="sr-only"
            name={id}
            onChange={() => onChange(option)}
            type="radio"
          />
          {yearly === option && (
            <motion.span
              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] dark:bg-white/15"
              layoutId={`${id}-thumb`}
              transition={{ type: "spring", stiffness: 500, damping: 40 }}
            />
          )}
          <span className="relative">
            {option ? "Yearly, 2 months free" : "Monthly"}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
