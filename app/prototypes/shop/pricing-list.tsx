"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  EASE_OUT,
  FOCUS,
  INK,
  MUTED,
  Rolling,
  Swap,
  Tick,
} from "./shared";

const PLANS = [
  {
    id: "hobby",
    name: "Hobby",
    line: "For side projects",
    month: 0,
    year: 0,
    gets: ["1 project", "10 exports a month"],
  },
  {
    id: "studio",
    name: "Studio",
    line: "For people who do this for a living",
    month: 24,
    year: 20,
    gets: [
      "Unlimited projects",
      "4K exports, no watermark",
      "Your own fonts",
      "30 days of history",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    line: "For up to ten people",
    month: 90,
    year: 75,
    gets: ["Everything in Studio", "Ten seats", "Client review links"],
  },
];

const SPRING = { type: "spring", stiffness: 420, damping: 40 } as const;

/**
 * Pricing as one short list: the plan you're on opens to show what you get,
 * and a single button always says what it will cost.
 */
export function PricingList() {
  const uid = useId();
  const [picked, setPicked] = useState("studio");
  const [yearly, setYearly] = useState(true);
  const plan = PLANS.find((p) => p.id === picked) ?? PLANS[0];
  const price = (p: (typeof PLANS)[number]) => (yearly ? p.year : p.month);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <section
        aria-label="Pricing"
        className={cn("w-full max-w-[400px] rounded-[28px] p-3", CARD)}
      >
        <div className="flex h-11 items-center justify-between pr-1 pl-3">
          <h3 className="font-semibold text-[17px] tracking-tight">
            Pick a plan
          </h3>
          <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-white/5">
            <legend className="sr-only">Billing</legend>
            {[
              { label: "Monthly", on: !yearly, value: false },
              { label: "Yearly", on: yearly, value: true },
            ].map((option) => (
              <button
                aria-pressed={option.on}
                className={cn(
                  "relative h-8 rounded-full px-3.5 font-medium text-[13px] transition-colors",
                  option.on
                    ? ""
                    : cn(MUTED, "hover:text-zinc-900 dark:hover:text-white"),
                  FOCUS
                )}
                key={option.label}
                onClick={() => setYearly(option.value)}
                type="button"
              >
                {option.on && (
                  <motion.span
                    className="absolute inset-0 bg-white shadow-sm dark:bg-white/15"
                    layoutId={`${uid}-billing`}
                    style={{ borderRadius: 999 }}
                  />
                )}
                <span className="relative">{option.label}</span>
              </button>
            ))}
          </fieldset>
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          {PLANS.map((p) => {
            const on = p.id === picked;
            const saved = (p.month - p.year) * 12;
            return (
              <div className="relative" key={p.id}>
                {on && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 border-[1.5px] border-zinc-900 dark:border-white"
                    layoutId={`${uid}-picked`}
                    style={{ borderRadius: 18 }}
                  />
                )}
                <label
                  className={cn(
                    "relative block cursor-pointer rounded-[18px] px-4 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-zinc-900/15 dark:has-[:focus-visible]:ring-white/20",
                    !on && "hover:bg-zinc-50 dark:hover:bg-white/[0.04]"
                  )}
                >
                  <input
                    checked={on}
                    className="sr-only"
                    name={`${uid}-plan`}
                    onChange={() => setPicked(p.id)}
                    type="radio"
                    value={p.id}
                  />
                  <span className="flex min-h-[68px] items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-[15px]">
                        {p.name}
                      </span>
                      <span className={cn("block text-[13px]", MUTED)}>
                        {p.line}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold text-[17px] tracking-tight">
                        <Rolling value={price(p)} />
                      </span>
                      <span
                        className={cn("flex justify-end text-[13px]", MUTED)}
                      >
                        <Swap id={`${yearly && saved > 0}`}>
                          {yearly && saved > 0 ? `Save $${saved}` : "a month"}
                        </Swap>
                      </span>
                    </span>
                  </span>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span
                        animate={{ height: "auto", opacity: 1 }}
                        className="block overflow-hidden"
                        exit={{ height: 0, opacity: 0 }}
                        initial={{ height: 0, opacity: 0 }}
                        transition={{
                          height: SPRING,
                          opacity: { duration: 0.15 },
                        }}
                      >
                        <span className="block space-y-2 pt-0.5 pb-4 text-[14px]">
                          {p.gets.map((get, i) => (
                            <span className="flex items-center gap-2" key={get}>
                              <Tick
                                className="text-emerald-600 dark:text-emerald-400"
                                delay={0.08 + i * 0.05}
                              />
                              {get}
                            </span>
                          ))}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </label>
              </div>
            );
          })}
        </div>

        <button
          className={cn(
            "mt-3 flex h-12 w-full items-center justify-center rounded-[16px] font-medium text-[15px] transition-colors",
            INK,
            FOCUS
          )}
          type="button"
        >
          <Swap id={plan.id}>
            {price(plan) === 0 ? "Start for free" : `Start with ${plan.name}`}
          </Swap>
        </button>
        <motion.p
          animate={{ opacity: 1 }}
          className={cn("pt-3 pb-1.5 text-center text-[13px]", MUTED)}
          key={`${plan.id}-${yearly}`}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {price(plan) === 0 && "No card needed."}
          {price(plan) > 0 &&
            (yearly
              ? `$${plan.year * 12} billed once a year.`
              : `$${plan.month} billed every month.`)}
        </motion.p>
      </section>
    </MotionConfig>
  );
}
