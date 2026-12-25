"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE_OUT, FOCUS, INK, MUTED, Rolling } from "./shared";

const MAX = 36;
const PLANS = [
  { id: "monthly", name: "Monthly", every: 1, price: 9, unit: "$9 a month" },
  { id: "yearly", name: "Yearly", every: 12, price: 79, unit: "$79 a year" },
  {
    id: "once",
    name: "Forever",
    every: Number.POSITIVE_INFINITY,
    price: 149,
    unit: "$149 once",
  },
];
const TOP = 9 * MAX;

const payments = (every: number, months: number) =>
  Number.isFinite(every) ? Math.ceil(months / every) : 1;

const span = (months: number) => {
  if (months < 12) {
    return months === 1 ? "1 month" : `${months} months`;
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const text = years === 1 ? "1 year" : `${years} years`;
  return rest ? `${text}, ${rest} mo` : text;
};

/**
 * Monthly, yearly or once? Say how long you'll stay and each payment lands
 * as a block. The plan that costs least climbs to the top.
 */
export function PricingTime() {
  const uid = useId();
  const [months, setMonths] = useState(14);
  const rows = PLANS.map((plan) => ({
    ...plan,
    blocks: payments(plan.every, months),
    total: payments(plan.every, months) * plan.price,
  })).sort((a, b) => a.total - b.total);
  const best = rows[0];

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Pricing"
        className={cn("w-full max-w-[460px] rounded-[28px] p-5 sm:p-6", CARD)}
      >
        <label className={cn("block text-[14px]", MUTED)} htmlFor={uid}>
          If you keep it for
        </label>
        <p className="mt-0.5 font-semibold text-[28px] tabular-nums leading-9 tracking-tight">
          {span(months)}
        </p>
        <div className="group relative mt-3 h-11">
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
            <div
              className="h-full bg-zinc-900 dark:bg-white"
              style={{
                width: `calc(12px + (100% - 24px) * ${(months - 1) / (MAX - 1)})`,
              }}
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute top-1/2 size-6 -translate-y-1/2 rounded-full border-[6px] border-zinc-900 bg-white group-has-[:focus-visible]:ring-4 group-has-[:focus-visible]:ring-zinc-900/20 dark:border-white dark:bg-zinc-900 dark:group-has-[:focus-visible]:ring-white/25"
            style={{
              left: `calc((100% - 24px) * ${(months - 1) / (MAX - 1)})`,
            }}
          />
          <input
            aria-valuetext={`${span(months)}, ${best.name} costs least`}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            id={uid}
            max={MAX}
            min={1}
            onChange={(event) => setMonths(Number(event.target.value))}
            type="range"
            value={months}
          />
        </div>

        <ul className="mt-4 space-y-4">
          {rows.map((row) => {
            const on = row.id === best.id;
            return (
              <motion.li
                key={row.id}
                layout="position"
                transition={{ type: "spring", stiffness: 420, damping: 40 }}
              >
                <div className="flex items-baseline justify-between text-[14px]">
                  <span className="font-medium">
                    {row.name}
                    <span className={cn("ml-2 font-normal", MUTED)}>
                      {row.unit}
                    </span>
                  </span>
                  <Rolling
                    className={cn(
                      "font-semibold text-[17px] tracking-tight",
                      on && "text-emerald-700 dark:text-emerald-400"
                    )}
                    value={row.total}
                  />
                </div>
                <div className="mt-1.5 flex h-9 gap-[2px]">
                  <AnimatePresence initial={false}>
                    {Array.from({ length: row.blocks }, (_, i) => i).map(
                      (block) => (
                        <motion.span
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            "h-full shrink-0 transition-colors duration-200",
                            on
                              ? "bg-emerald-600 dark:bg-emerald-500"
                              : "bg-zinc-200 dark:bg-white/15"
                          )}
                          exit={{ opacity: 0, transition: { duration: 0.08 } }}
                          initial={{ opacity: 0, y: -10 }}
                          key={block}
                          style={{
                            width: `calc(${(row.price / TOP) * 100}% - 2px)`,
                            borderRadius: row.blocks > 6 ? 3 : 8,
                          }}
                          transition={{ duration: 0.22, ease: EASE_OUT }}
                        />
                      )
                    )}
                  </AnimatePresence>
                </div>
              </motion.li>
            );
          })}
        </ul>

        <button
          className={cn(
            "mt-6 h-12 w-full rounded-[14px] font-medium text-[15px] transition-colors",
            INK,
            FOCUS
          )}
          type="button"
        >
          Get {best.name.toLowerCase()}, {best.unit}
        </button>
      </section>
    </MotionConfig>
  );
}
