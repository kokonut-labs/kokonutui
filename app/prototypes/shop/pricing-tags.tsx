"use client";

import {
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Billing, PLANS, type Plan } from "./shared";

const W = 256;
const H = 428;
/** A swing tag: long corners at the top, soft ones at the bottom. */
const TAG = `path("M70 0H${W - 70}C${W - 60} 0 ${W - 52} 4 ${W - 45} 11L${W - 11} 47C${W - 4} 54 ${W} 63 ${W} 73V${H - 26}C${W} ${H - 11} ${W - 11} ${H} ${W - 26} ${H}H26C11 ${H} 0 ${H - 11} 0 ${H - 26}V73C0 63 4 54 11 47L45 11C52 4 60 0 70 0Z")`;

const LOOKS = [
  { paper: "#ffffff", ink: "#18181b", soft: "#71717a", rule: "#e4e4e7" },
  { paper: "#d9381e", ink: "#ffffff", soft: "#ffe1d9", rule: "#ffffff40" },
  { paper: "#ffffff", ink: "#18181b", soft: "#71717a", rule: "#e4e4e7" },
];

/**
 * Plans as price tags on a rail. Switch to yearly and they turn over to the
 * price on the back, one after the other, still swinging on their strings.
 */
export function PricingTags() {
  const [yearly, setYearly] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Plans" className="w-full max-w-[920px]">
        <Billing id="tags" onChange={setYearly} yearly={yearly} />
        <div className="relative mt-8 -mb-6">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[7px] rounded-full bg-zinc-300 dark:bg-zinc-700"
          />
          <ul className="relative -mt-2 flex snap-x snap-mandatory justify-start gap-6 overflow-x-auto px-[calc(50%-128px)] pt-2 pb-10 [scrollbar-width:none] md:justify-evenly md:gap-0 md:overflow-visible md:px-0">
            {PLANS.map((plan, i) => (
              <li className="snap-center" key={plan.id}>
                <Tag index={i} plan={plan} yearly={yearly} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </MotionConfig>
  );
}

function Tag({
  plan,
  index,
  yearly,
}: {
  plan: Plan;
  index: number;
  yearly: boolean;
}) {
  const swing = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const first = useRef(true);
  const last = useRef(0);

  const push = (velocity: number) => {
    if (!reduceMotion) {
      animate(swing, 0, {
        type: "spring",
        stiffness: 38,
        damping: 2.4,
        velocity,
      });
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: a turn gives the tag a push, nothing else does
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => push(index % 2 ? -26 : 26), index * 90);
    return () => clearTimeout(timer);
  }, [yearly]);

  return (
    <motion.div
      className="origin-top"
      onPointerEnter={(event) => {
        last.current = event.clientX;
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          push(event.clientX > last.current ? -14 : 14);
        }
      }}
      style={{ rotate: swing, width: W }}
    >
      <svg
        aria-hidden="true"
        className="relative z-10 mx-auto -mb-[25px] block overflow-visible text-zinc-500 dark:text-zinc-400"
        fill="none"
        height="78"
        viewBox="0 0 40 78"
        width="40"
      >
        <path
          d="M20 72C14 50 13 24 14 4a6 6 0 0 1 12 0c1 20 0 46-6 68"
          stroke="currentColor"
          strokeWidth="1.75"
        />
      </svg>
      <div className="[perspective:1400px]" style={{ height: H }}>
        <motion.div
          animate={{ rotateY: yearly ? 180 : 0 }}
          className="relative size-full [transform-style:preserve-3d]"
          initial={false}
          transition={{
            type: "spring",
            stiffness: 90,
            damping: 15,
            delay: index * 0.09,
          }}
        >
          <Face
            hidden={yearly}
            look={LOOKS[index]}
            plan={plan}
            price={plan.monthly}
            terms={plan.monthly ? "Billed every month" : "Always"}
          />
          <Face
            back
            hidden={!yearly}
            look={LOOKS[index]}
            plan={plan}
            price={plan.yearly}
            terms={
              plan.yearly ? `$${plan.yearly * 12} billed once a year` : "Always"
            }
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

function Face({
  back,
  hidden,
  look,
  plan,
  price,
  terms,
}: {
  back?: boolean;
  hidden: boolean;
  look: (typeof LOOKS)[number];
  plan: Plan;
  price: number;
  terms: string;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 drop-shadow-[0_10px_16px_rgba(0,0,0,0.13)] [backface-visibility:hidden]",
        back && "[transform:rotateY(180deg)]"
      )}
      inert={hidden}
    >
      <div
        className="flex size-full flex-col px-6 pt-[62px] pb-6"
        style={{ backgroundColor: look.paper, clipPath: TAG, color: look.ink }}
      >
        <span
          aria-hidden="true"
          className="absolute top-3.5 left-1/2 size-[18px] -translate-x-1/2 rounded-full bg-zinc-50 ring-[3px] ring-zinc-300 dark:bg-zinc-950 dark:ring-zinc-400"
        />
        <h3 className="font-medium text-[16px]">{plan.name}</h3>
        <p className="mt-2 font-semibold text-[72px] leading-[0.95] tracking-[-0.06em]">
          ${price}
        </p>
        <p className="mt-1 text-[13px]" style={{ color: look.soft }}>
          {terms}
        </p>
        <ul
          className="mt-5 space-y-2 border-t pt-5 text-[14px]"
          style={{ borderColor: look.rule }}
        >
          {plan.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <button
          className="mt-auto h-11 rounded-full font-medium text-[14px] outline-hidden transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2"
          style={{ backgroundColor: look.ink, color: look.paper }}
          type="button"
        >
          {plan.action}
        </button>
      </div>
    </div>
  );
}
