"use client";

import { Check } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Billing, FOCUS, PLANS, Rolling } from "./shared";

/**
 * Three quiet columns on one tray. The plan you look at gets the sheet of
 * paper: it slides under your pointer, and only that plan is in full ink.
 */
export function PricingLift() {
  const [active, setActive] = useState("studio");
  const [yearly, setYearly] = useState(true);

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 380, damping: 36 }}
    >
      <section aria-label="Plans" className="w-full max-w-[920px]">
        <Billing id="lift" onChange={setYearly} yearly={yearly} />
        <ul className="isolate mt-6 grid rounded-[36px] bg-zinc-100 p-2 md:grid-cols-3 dark:bg-white/[0.05]">
          {PLANS.map((plan) => {
            const on = plan.id === active;
            return (
              // biome-ignore lint/a11y/noNoninteractiveElementInteractions: only moves the highlight, the plan button does the work
              <li
                className="relative flex flex-col p-7 md:min-h-[452px]"
                key={plan.id}
                onFocus={() => setActive(plan.id)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    setActive(plan.id);
                  }
                }}
              >
                {on && (
                  <motion.span
                    className="absolute inset-0 -z-10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05),0_12px_32px_-12px_rgba(0,0,0,0.14)] dark:bg-zinc-800 dark:shadow-none"
                    layoutId="lift-sheet"
                    style={{ borderRadius: 28 }}
                  />
                )}
                <h3 className="font-medium text-[15px] text-zinc-900 dark:text-white">
                  {plan.name}
                </h3>
                <p className="mt-6 flex items-baseline gap-2">
                  <Rolling
                    className={cn(
                      "font-semibold text-[60px] leading-none tracking-[-0.05em] transition-colors duration-300",
                      on
                        ? "text-zinc-900 dark:text-white"
                        : "text-zinc-400 dark:text-zinc-500"
                    )}
                    value={yearly ? plan.yearly : plan.monthly}
                  />
                  <span className="text-[14px] text-zinc-500 dark:text-zinc-400">
                    a month
                  </span>
                </p>
                <p className="mt-4 min-h-11 max-w-[24ch] text-pretty text-[15px] text-zinc-600 leading-snug dark:text-zinc-400">
                  {plan.line}
                </p>
                <ul className="mt-6 mb-8 space-y-3 text-[14px]">
                  {plan.features.map((feature, i) => (
                    <li
                      className={cn(
                        "flex items-center gap-2.5 transition-colors duration-300",
                        on
                          ? "text-zinc-900 dark:text-zinc-100"
                          : "text-zinc-500 dark:text-zinc-400"
                      )}
                      key={feature}
                      style={{ transitionDelay: on ? `${i * 35}ms` : "0ms" }}
                    >
                      <Check
                        aria-hidden="true"
                        className="size-4 shrink-0"
                        strokeWidth={2}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  className={cn(
                    "mt-auto h-12 w-full rounded-full font-medium text-[15px] transition-colors duration-200",
                    on
                      ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                      : "bg-zinc-200/80 text-zinc-900 dark:bg-white/[0.08] dark:text-white",
                    FOCUS,
                    "focus-visible:ring-offset-2"
                  )}
                  type="button"
                >
                  {plan.action}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </MotionConfig>
  );
}
