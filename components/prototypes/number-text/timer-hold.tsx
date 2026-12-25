"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Pill, prefersReduced, Roll, SOLID } from "./shared";

const HOLD = 60;
const LOW = 15;
const START = 42;

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The time you have left to pay, as a bar that drains behind its own label. */
export default function HoldTimerDemo() {
  const [left, setLeft] = useState(START);
  const [up, setUp] = useState(false);
  const [paid, setPaid] = useState(false);
  const end = useRef(0);
  const fill = useMotionValue(START / HOLD);
  const clip = useTransform(
    fill,
    (f) => `inset(0 ${((1 - f) * 100).toFixed(2)}% 0 0 round 20px)`
  );
  const gone = left === 0;
  const low = left <= LOW;

  useEffect(() => {
    if (paid) {
      return;
    }
    end.current ||= Date.now() + START * 1000;
    const timer = setInterval(() => {
      const rest = Math.max(0, (end.current - Date.now()) / 1000);
      setUp(false);
      setLeft(Math.ceil(rest));
      if (!fill.isAnimating()) {
        fill.set(Math.min(1, rest / HOLD));
      }
    }, 50);
    return () => clearInterval(timer);
  }, [fill, paid]);

  const extend = () => {
    end.current = Date.now() + HOLD * 1000;
    setUp(true);
    setLeft(HOLD);
    if (prefersReduced()) {
      fill.set(1);
    } else {
      animate(fill, 0.992, { type: "spring", visualDuration: 0.55, bounce: 0 });
    }
  };

  const label = (
    <span className="flex h-full items-center justify-between px-4 font-medium text-[14px]">
      <span>{gone ? "Seats released" : "Seats held for you"}</span>
      <Roll className="font-semibold" text={clock(left)} up={up} />
    </span>
  );

  return (
    <div className="w-full max-w-[400px] rounded-[28px] bg-white p-2 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.16)] ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:shadow-none dark:ring-white/10">
      <div
        className={cn(
          "relative h-12 overflow-hidden rounded-[20px] bg-zinc-100 transition-colors duration-500 dark:bg-zinc-800",
          low
            ? "text-[#c2330a] dark:text-[#ff8a5c]"
            : "text-zinc-900 dark:text-white"
        )}
        role="timer"
      >
        {label}
        <motion.div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 text-white transition-colors duration-500",
            low ? "bg-[#e0430f]" : "bg-[#1a7f4b]"
          )}
          style={{ clipPath: clip }}
        >
          {label}
        </motion.div>
      </div>
      <div
        className={cn(
          "px-4 pt-6 pb-4 transition-opacity duration-500",
          gone && "opacity-45"
        )}
      >
        <p className="font-semibold text-[21px] text-zinc-900 tracking-[-0.025em] dark:text-white">
          Winter Session, Seoul
        </p>
        <p className="mt-1 text-[14px] text-zinc-500 dark:text-zinc-400">
          Friday 29 January, 22:00
        </p>
        <dl className="mt-6 space-y-2.5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">
              Row F, seats 12 and 13
            </dt>
            <dd className="text-zinc-900 tabular-nums dark:text-white">
              $148.00
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Fees</dt>
            <dd className="text-zinc-900 tabular-nums dark:text-white">
              $9.40
            </dd>
          </div>
        </dl>
      </div>
      <div className="flex gap-2 p-2">
        <Pill className="h-11" onClick={extend}>
          {gone ? "Find them again" : "More time"}
        </Pill>
        <Pill
          className={cn("h-11 flex-1", SOLID)}
          disabled={gone}
          onClick={() => {
            if (paid) {
              end.current = Date.now() + left * 1000;
            }
            setPaid((p) => !p);
          }}
        >
          {paid ? "Paid, see tickets" : "Pay $157.40"}
        </Pill>
      </div>
    </div>
  );
}
