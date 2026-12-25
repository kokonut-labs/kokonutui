"use client";

import { ArrowRight } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE_OUT, PLANS, type Plan } from "./shared";

const TINTS = ["#d5dfc3", "#f6b99d", "#b8cdeb"];
const GAP = 8;
const SPRING = { type: "spring", stiffness: 260, damping: 32 } as const;

/**
 * Three panels of color. The open one says everything in big type, the other
 * two wait at the side with a name and a price; press one and it takes over.
 */
export function PricingPanels() {
  const [active, setActive] = useState(1);
  const [width, setWidth] = useState(920);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const wide = width >= 640;
  const closed = wide ? Math.round(width * 0.17) : 84;
  const height = wide ? 484 : 432;
  const open = wide ? width - (closed + GAP) * 2 : width;

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <section aria-label="Plans" className="w-full max-w-[920px]" ref={root}>
        <div
          className={cn("flex", wide ? "flex-row" : "flex-col")}
          style={{ gap: GAP }}
        >
          {PLANS.map((plan, i) => {
            const on = i === active;
            const size = on ? open : closed;
            return (
              <motion.article
                animate={
                  wide
                    ? { width: size, height }
                    : { width, height: on ? height : closed }
                }
                className="relative overflow-hidden text-zinc-900"
                initial={false}
                key={plan.id}
                style={{ backgroundColor: TINTS[i], borderRadius: 32 }}
              >
                <Closed
                  on={on}
                  onPress={() => setActive(i)}
                  plan={plan}
                  wide={wide}
                />
                <Open height={height} on={on} plan={plan} width={open} />
              </motion.article>
            );
          })}
        </div>
      </section>
    </MotionConfig>
  );
}

function Closed({
  on,
  onPress,
  plan,
  wide,
}: {
  on: boolean;
  onPress: () => void;
  plan: Plan;
  wide: boolean;
}) {
  return (
    <motion.button
      animate={{ opacity: on ? 0 : 1 }}
      aria-expanded={on}
      aria-label={`${plan.name}, $${plan.monthly} a month`}
      className={cn(
        "absolute inset-0 z-10 flex justify-between p-7 text-left transition-colors hover:bg-black/[0.04]",
        wide ? "flex-col items-start" : "items-center",
        "outline-hidden focus-visible:rounded-[32px] focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset"
      )}
      inert={on}
      initial={false}
      onClick={onPress}
      transition={{ duration: on ? 0.1 : 0.25, delay: on ? 0 : 0.15 }}
      type="button"
    >
      <span className="font-medium text-[17px]">{plan.name}</span>
      <span className="font-semibold text-[34px] leading-none tracking-[-0.04em]">
        ${plan.monthly}
      </span>
    </motion.button>
  );
}

function Open({
  on,
  plan,
  width,
  height,
}: {
  on: boolean;
  plan: Plan;
  width: number;
  height: number;
}) {
  return (
    <motion.div
      animate={{ opacity: on ? 1 : 0 }}
      // Laid out at its full size, so nothing reflows while the panel opens.
      className="absolute top-0 left-0 flex flex-col justify-between p-7 sm:p-9"
      inert={!on}
      initial={false}
      style={{ width, height }}
      transition={{ duration: on ? 0.35 : 0.12, delay: on ? 0.12 : 0 }}
    >
      <div>
        <h3 className="font-semibold text-[28px] leading-none tracking-[-0.03em]">
          {plan.name}
        </h3>
        <p className="mt-2 text-[16px] text-zinc-900/70">{plan.line}</p>
        <ul className="mt-6 text-[15px] sm:mt-8">
          {plan.features.map((feature, i) => (
            <motion.li
              animate={{ opacity: on ? 1 : 0, x: on ? 0 : 16 }}
              className="border-zinc-900/15 border-t py-2.5"
              initial={false}
              key={feature}
              transition={{
                duration: on ? 0.4 : 0.1,
                ease: EASE_OUT,
                delay: on ? 0.14 + i * 0.04 : 0,
              }}
            >
              {feature}
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="flex items-end justify-between gap-4">
        <p className="flex items-end gap-2">
          <span className="font-semibold text-[72px] leading-[0.78] tracking-[-0.06em] sm:text-[104px]">
            ${plan.monthly}
          </span>
          <span className="text-[14px] text-zinc-900/70 leading-none">
            a month
          </span>
        </p>
        <button
          aria-label={plan.action}
          className="flex h-13 items-center gap-2 rounded-full bg-zinc-900 px-5 font-medium text-[15px] text-white outline-hidden transition-colors hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 max-sm:w-13 max-sm:justify-center max-sm:px-0"
          type="button"
        >
          <span className="max-sm:hidden">{plan.action}</span>
          <ArrowRight aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
    </motion.div>
  );
}
