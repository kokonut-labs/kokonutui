"use client";

import { Check, Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE, Face, FOCUS, Rolling } from "./lib";

const GOING = ["Theo", "Ines", "Noah", "Sofia", "Lena"];
const OTHERS = 23;
const SPOTS = 30;
const ME = "Yuna";
const SPRING = { type: "spring", duration: 0.55, bounce: 0.2 } as const;

/** Say yes and your face leaves the button and takes the front seat. */
export default function AvatarsJoin() {
  const id = useId();
  const [going, setGoing] = useState(false);
  const faces = going ? [ME, ...GOING.slice(0, 4)] : GOING;
  const total = OTHERS + (going ? 1 : 0);
  const me = (size: number) => (
    <motion.span
      className="block rounded-full"
      layoutId={`${id}-me`}
      style={{ borderRadius: 999, zIndex: 20 }}
    >
      <Face name={ME} size={size} />
    </motion.span>
  );

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className={cn(CARD, "w-full max-w-[400px] p-2")}>
        <div className="px-4 pt-4 pb-5">
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
            Sunday, 7:30 · Ttukseom park
          </p>
          <h3 className="mt-1 font-semibold text-[21px] leading-tight tracking-tight">
            Slow 5K along the river
          </h3>
          <div className="mt-6 flex items-center gap-3">
            <div className="flex h-10">
              <AnimatePresence initial={false} mode="popLayout">
                {faces.map((f, i) => (
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "relative rounded-full ring-[2.5px] ring-white dark:ring-zinc-900",
                      i > 0 && "-ml-2.5 max-[430px]:-ml-4.5"
                    )}
                    exit={{
                      opacity: 0,
                      scale: 0.6,
                      transition: { duration: 0.15 },
                    }}
                    initial={f === ME ? false : { opacity: 0, scale: 0.6 }}
                    key={f}
                    layout="position"
                    style={{ zIndex: 10 - i }}
                  >
                    {f === ME ? me(40) : <Face name={f} size={40} />}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
            <div className="min-w-0 flex-1 text-[13.5px] leading-[1.4]">
              <span className="relative block h-[19px] overflow-hidden font-medium">
                <AnimatePresence initial={false}>
                  <motion.span
                    animate={{ y: 0, opacity: 1 }}
                    className="absolute inset-0 whitespace-nowrap"
                    exit={{ y: going ? -16 : 16, opacity: 0 }}
                    initial={{ y: going ? 16 : -16, opacity: 0 }}
                    key={going ? "you" : "them"}
                    transition={{ duration: 0.3, ease: EASE }}
                  >
                    {going ? "You, Theo and Ines" : "Theo, Ines and Noah"}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="flex items-baseline gap-1 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                and <Rolling value={total - 3} /> more
              </span>
            </div>
          </div>
        </div>
        <button
          aria-pressed={going}
          className={cn(
            "relative flex h-12 w-full items-center justify-center rounded-2xl font-medium text-[15px] transition-colors duration-300",
            going
              ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200/80 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/20"
              : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
            FOCUS
          )}
          onClick={() => setGoing((g) => !g)}
          type="button"
        >
          <span className="absolute left-2 flex size-8 items-center justify-center">
            {!going && me(32)}
          </span>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2"
              exit={{ opacity: 0, y: going ? -10 : 10 }}
              initial={{ opacity: 0, y: going ? 10 : -10 }}
              key={going ? "going" : "join"}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {going ? (
                <Check aria-hidden className="size-[18px]" />
              ) : (
                <Plus aria-hidden className="size-[18px]" />
              )}
              {going ? "You’re going" : "I’m in"}
            </motion.span>
          </AnimatePresence>
          <span className="absolute right-4 flex items-baseline gap-1 text-[13px] opacity-70">
            <Rolling value={SPOTS - total} /> left
          </span>
        </button>
      </div>
    </MotionConfig>
  );
}
