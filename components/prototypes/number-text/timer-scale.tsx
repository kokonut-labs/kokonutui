"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Roll } from "./shared";

const UNITS = [
  { id: "day", size: 86_400 },
  { id: "hour", size: 3600 },
  { id: "minute", size: 60 },
  { id: "second", size: 1 },
];
const JUMPS = [
  { label: "2 days", at: 2 * 86_400 + 7 * 3600 + 24 * 60 + 9 },
  { label: "3 hours", at: 3 * 3600 + 41 * 60 + 12 },
  { label: "2 minutes", at: 2 * 60 + 18 },
  { label: "10 seconds", at: 11 },
];

/**
 * A countdown that shows the two units that matter. When the bigger one runs
 * out it leaves, and the next one grows into its place.
 */
export default function ScaleTimerDemo() {
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(JUMPS[0].at);
  const [jump, setJump] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    setEnd(Date.now() + JUMPS[jump].at * 1000);
  }, [jump]);
  useEffect(() => {
    if (!end) {
      return;
    }
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [end]);

  const lead = UNITS.findIndex((u) => left >= u.size);
  const shown = lead < 0 ? [] : UNITS.slice(lead, lead + 2);
  const spring = reduced
    ? { duration: 0 }
    : ({ type: "spring", visualDuration: 0.6, bounce: 0 } as const);

  return (
    <div className="flex w-full max-w-[620px] flex-col items-center px-3">
      <p className="text-[15px] text-zinc-500 dark:text-zinc-400">
        {left > 0 ? "Doors open in" : "Friday 29 January, Seoul"}
      </p>
      <div className="flex h-[210px] w-full items-center justify-center overflow-hidden sm:h-[250px]">
        <div
          aria-label={shown
            .map((u) => {
              const n = Math.floor(
                (left % (UNITS[UNITS.indexOf(u) - 1]?.size ?? 1e12)) / u.size
              );
              return `${n} ${u.id}${n === 1 ? "" : "s"}`;
            })
            .join(" ")}
          className="flex items-end justify-center text-zinc-900 dark:text-white"
          role="timer"
        >
          <AnimatePresence initial={false}>
            {shown.map((unit, i) => {
              const above = UNITS[UNITS.indexOf(unit) - 1]?.size;
              const n = Math.floor((above ? left % above : left) / unit.size);
              const alone = shown.length === 1;
              let size =
                i === 0
                  ? "clamp(96px, 27vw, 176px)"
                  : "clamp(48px, 13vw, 84px)";
              if (alone) {
                size = "clamp(150px, 44vw, 240px)";
              }
              return (
                <motion.div
                  animate={{ opacity: 1, width: "auto", filter: "blur(0px)" }}
                  aria-hidden="true"
                  className="flex flex-col items-center"
                  exit={{ opacity: 0, width: 0, filter: "blur(12px)" }}
                  initial={{ opacity: 0, width: 0, filter: "blur(12px)" }}
                  key={unit.id}
                  transition={spring}
                >
                  <motion.span
                    animate={{ fontSize: size }}
                    className="px-[0.09em] font-semibold leading-[0.74] tracking-[-0.05em]"
                    initial={false}
                    transition={spring}
                  >
                    <Roll
                      text={i === 0 ? String(n) : String(n).padStart(2, "0")}
                      up={false}
                    />
                  </motion.span>
                  <span
                    className={cn(
                      "mt-5 text-[14px] text-zinc-500 dark:text-zinc-400",
                      alone && "sr-only"
                    )}
                  >
                    {n === 1 ? unit.id : `${unit.id}s`}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {left === 0 ? (
            <motion.p
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              className="font-semibold text-[clamp(52px,15vw,108px)] leading-none tracking-[-0.055em]"
              initial={{ opacity: 0, scale: 0.9, filter: "blur(12px)" }}
              transition={spring}
            >
              Come in.
            </motion.p>
          ) : null}
        </div>
      </div>
      <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
        <legend className="sr-only">Skip to</legend>
        {JUMPS.map((j, i) => (
          <button
            aria-pressed={jump === i}
            className={cn(
              "h-8 whitespace-nowrap rounded-full px-2.5 font-medium text-[12.5px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset sm:px-4 sm:text-[13px] dark:focus-visible:ring-white/50",
              jump === i
                ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            key={j.label}
            onClick={() => {
              setJump(i);
              setEnd(Date.now() + j.at * 1000);
            }}
            type="button"
          >
            {j.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
