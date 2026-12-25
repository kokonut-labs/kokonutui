"use client";

import { MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, FOCUS, INK, MUTED, Rolling, Swap } from "./shared";

interface Plan {
  id: string;
  name: string;
  /** Monthly cost for a team, or null when the team doesn't fit. */
  cost: (people: number) => number | null;
  how: string;
  values: string[];
  /** Bar colour of the team sizes where this plan wins. */
  tone: string;
}

const MAX = 60;
const FEATURES = ["Projects", "Storage", "Support", "Single sign-on"];
const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    cost: (n) => (n <= 3 ? 0 : null),
    how: "Up to 3 people",
    values: ["3", "1 GB", "Community", "No"],
    tone: "bg-zinc-400 dark:bg-zinc-500",
  },
  {
    id: "team",
    name: "Team",
    cost: (n) => n * 12,
    how: "$12 a person",
    values: ["Unlimited", "100 GB", "Email", "No"],
    tone: "bg-sky-600 dark:bg-sky-400",
  },
  {
    id: "company",
    name: "Company",
    cost: () => 420,
    how: "One flat price",
    values: ["Unlimited", "2 TB", "Same day", "Yes"],
    tone: "bg-orange-600 dark:bg-orange-400",
  },
];

const cheapest = (people: number) =>
  PLANS.reduce((best, plan) => {
    const cost = plan.cost(people);
    const bestCost = best.cost(people);
    return cost !== null && (bestCost === null || cost < bestCost)
      ? plan
      : best;
  });

/**
 * A pricing table that answers "which one is for us?". Say how many people
 * you are: every price becomes your price and the frame moves to the plan
 * that costs you least.
 */
export function PricingSeats() {
  const uid = useId();
  const [people, setPeople] = useState(12);
  const best = cheapest(people);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Pricing"
        className={cn("w-full max-w-[680px] rounded-[28px] p-4 sm:p-6", CARD)}
      >
        <div className="flex items-baseline justify-between gap-4 px-1">
          <label
            className="font-semibold text-[17px] tracking-tight"
            htmlFor={uid}
          >
            How many people are you?
          </label>
          <span className="flex items-baseline gap-1 font-semibold text-[22px] tracking-tight">
            <Rolling format={String} value={people} />
          </span>
        </div>

        {/* One bar per person, coloured by the plan that wins at that size. */}
        <div className="group relative mt-3 h-12 px-1">
          <div aria-hidden="true" className="flex h-full items-end gap-[2px]">
            {Array.from({ length: MAX }, (_, i) => i + 1).map((n) => (
              <span
                className={cn(
                  "flex-1 origin-bottom rounded-full transition-[height,background-color] duration-200 ease-out",
                  n <= people
                    ? cheapest(n).tone
                    : "bg-zinc-200 dark:bg-white/10"
                )}
                key={n}
                style={{ height: n === people ? 36 : 18 }}
              />
            ))}
          </div>
          <input
            aria-valuetext={`${people} people, ${best.name} costs least`}
            className="absolute inset-0 size-full cursor-ew-resize opacity-0"
            id={uid}
            max={MAX}
            min={1}
            onChange={(event) => setPeople(Number(event.target.value))}
            type="range"
            value={people}
          />
          <span className="pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded-xl ring-zinc-900/40 group-has-[:focus-visible]:ring-2 dark:ring-white/50" />
        </div>

        <div className="mt-6 grid grid-cols-3">
          {PLANS.map((plan) => {
            const cost = plan.cost(people);
            const on = plan.id === best.id;
            return (
              <div
                className="relative flex min-w-0 flex-col px-2.5 pt-4 pb-3 sm:px-4"
                key={plan.id}
              >
                {on && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 bg-zinc-100 dark:bg-white/[0.07]"
                    layoutId={`${uid}-best`}
                    style={{ borderRadius: 20 }}
                    transition={{ type: "spring", stiffness: 380, damping: 36 }}
                  />
                )}
                <div className="relative flex flex-1 flex-col">
                  <h3 className="flex items-center gap-1.5 font-medium text-[14px]">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", plan.tone)}
                    />
                    {plan.name}
                  </h3>
                  <p
                    className={cn(
                      "mt-2 h-8 font-semibold text-[22px] leading-8 tracking-tight transition-colors sm:text-[28px]",
                      cost === null && "text-zinc-400 dark:text-zinc-500"
                    )}
                  >
                    {cost === null ? (
                      <span className="font-medium text-[15px]">Too small</span>
                    ) : (
                      <Rolling value={cost} />
                    )}
                  </p>
                  <p className={cn("text-[13px]", MUTED)}>
                    <Swap id={on ? "best" : "how"}>
                      {on ? "Cheapest" : plan.how}
                    </Swap>
                  </p>
                  <button
                    className={cn(
                      "mt-4 h-10 rounded-[12px] font-medium text-[14px] transition-colors disabled:cursor-not-allowed",
                      on
                        ? INK
                        : "text-zinc-700 ring-1 ring-zinc-200 ring-inset hover:bg-zinc-100 disabled:text-zinc-400 disabled:hover:bg-transparent dark:text-zinc-200 dark:ring-white/10 dark:disabled:text-zinc-500 dark:hover:bg-white/5",
                      FOCUS
                    )}
                    disabled={cost === null}
                    type="button"
                  >
                    <span className="sm:hidden">Choose</span>
                    <span className="hidden sm:inline">Choose {plan.name}</span>
                  </button>
                  <dl className="mt-4 space-y-3 text-[13px] sm:text-[14px]">
                    {FEATURES.map((feature, f) => (
                      <div key={feature}>
                        <dt className={cn("text-[12px] sm:text-[13px]", MUTED)}>
                          {feature}
                        </dt>
                        <dd
                          className={cn(
                            "font-medium",
                            plan.values[f] === "No" &&
                              "font-normal text-zinc-500 dark:text-zinc-400"
                          )}
                        >
                          {plan.values[f]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            );
          })}
        </div>
        <p className={cn("mt-4 px-1 text-[13px]", MUTED)}>
          Prices are per month for the whole team. Cancel any time.
        </p>
      </section>
    </MotionConfig>
  );
}
