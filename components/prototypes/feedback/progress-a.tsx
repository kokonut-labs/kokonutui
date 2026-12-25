"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Stages: one bar for a job with several steps. Each step gets the width its
 * time deserves, finished steps join into one solid run, and when the job is
 * done the bar grows into the button you wanted all along.
 */

interface Stage {
  label: string;
  /** Usual seconds this step takes; sets its share of the bar. */
  seconds: number;
}

const STAGES: Stage[] = [
  { label: "Uploading", seconds: 5 },
  { label: "Checking sound", seconds: 2 },
  { label: "Writing captions", seconds: 4 },
  { label: "Publishing", seconds: 2 },
];
const TOTAL = STAGES.reduce((sum, s) => sum + s.seconds, 0);

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GROW = { type: "spring", duration: 0.55, bounce: 0.16 } as const;
const GAP = 4;

export function ProgressStagesDemo() {
  const [elapsed, setElapsed] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  const last = useRef(0);
  const done = elapsed >= TOTAL;

  useEffect(() => {
    if (done || cancelled) {
      return;
    }
    last.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000;
      last.current = now;
      // Real work comes in bursts.
      const pace = 0.55 + 0.9 * Math.abs(Math.sin(now / 700));
      setElapsed((t) => Math.min(t + dt * pace, TOTAL));
    }, 120);
    return () => window.clearInterval(id);
  }, [done, cancelled]);

  const restart = () => {
    setElapsed(0);
    setCancelled(false);
  };

  let before = 0;
  const parts = STAGES.map((stage) => {
    const value = Math.min(Math.max((elapsed - before) / stage.seconds, 0), 1);
    before += stage.seconds;
    return { ...stage, value };
  });
  const found = parts.findIndex((p) => p.value < 1);
  const current = found === -1 ? STAGES.length - 1 : found;
  const left = Math.max(1, Math.ceil(TOTAL - elapsed));
  let title = STAGES[current].label;
  let aside = `About ${left} s left`;
  if (cancelled) {
    title = "Upload cancelled";
    aside = "Nothing was published";
  } else if (done) {
    title = "Your video is live";
    aside = "Just now";
  }

  return (
    <MotionConfig reducedMotion="user">
      <section className="w-full max-w-[440px] rounded-[26px] bg-white p-5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div aria-live="polite" className="relative h-6 overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.p
                  animate={{ y: 0, opacity: 1 }}
                  className="truncate font-semibold text-[16px] leading-6 tracking-[-0.01em]"
                  exit={{ y: -18, opacity: 0 }}
                  initial={{ y: 18, opacity: 0 }}
                  key={title}
                  transition={{ duration: 0.32, ease: EASE_OUT }}
                >
                  {title}
                </motion.p>
              </AnimatePresence>
            </div>
            <p className="mt-0.5 truncate text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400">
              {aside}
            </p>
          </div>
          <button
            aria-label={done || cancelled ? "Start again" : "Cancel upload"}
            className="relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] text-zinc-500 outline-hidden transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            onClick={done || cancelled ? restart : () => setCancelled(true)}
            type="button"
          >
            {done || cancelled ? (
              "Start again"
            ) : (
              <X aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>

        <div className="relative mt-4 h-12">
          <motion.div
            animate={{ height: done ? 48 : 12, borderRadius: done ? 16 : 6 }}
            aria-label={title}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.round((elapsed / TOTAL) * 100)}
            className="absolute inset-x-0 top-0 overflow-hidden"
            initial={false}
            role="progressbar"
            transition={GROW}
          >
            <div className="flex h-full">
              {parts.map((part, i) => (
                <Segment
                  cancelled={cancelled}
                  done={done}
                  grow={part.seconds}
                  joined={i < current || done}
                  key={part.label}
                  last={i === parts.length - 1}
                  value={part.value}
                />
              ))}
            </div>
            <AnimatePresence initial={false}>
              {done && (
                <motion.a
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex items-center justify-center gap-2 rounded-2xl font-medium text-[14.5px] text-white outline-hidden transition-colors duration-150 hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-inset"
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  href="#watch"
                  initial={{ opacity: 0 }}
                  onClick={(e) => e.preventDefault()}
                  transition={{ duration: 0.25, delay: 0.22 }}
                >
                  Watch it
                  <ArrowRight aria-hidden="true" className="size-4" />
                </motion.a>
              )}
            </AnimatePresence>
          </motion.div>

          <ol
            className={cn(
              "absolute inset-x-0 top-[24px] flex text-[12.5px] leading-5 transition-opacity duration-200",
              done && "pointer-events-none opacity-0"
            )}
            style={{ gap: GAP }}
          >
            {parts.map((part, i) => (
              <li
                className={cn(
                  "min-w-0 transition-colors duration-300",
                  i === current && !cancelled
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
                key={part.label}
                style={{ flex: `${part.seconds} 1 0` }}
              >
                <span className="flex items-center">
                  <Tick show={part.value >= 1} />
                  <span className="truncate">
                    {["Upload", "Sound", "Captions", "Post"][i]}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </MotionConfig>
  );
}

function Segment({
  value,
  grow,
  joined,
  last,
  done,
  cancelled,
}: {
  value: number;
  grow: number;
  joined: boolean;
  last: boolean;
  done: boolean;
  cancelled: boolean;
}) {
  return (
    <motion.div
      animate={{ marginRight: joined || last ? 0 : GAP }}
      className={cn(
        "relative h-full overflow-hidden bg-zinc-200/80 transition-[border-radius] duration-300 dark:bg-zinc-700/70",
        joined ? "rounded-none" : "rounded-[3px]"
      )}
      initial={false}
      style={{ flex: `${grow} 1 0` }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      <motion.div
        animate={{ scaleX: value }}
        className={cn(
          "absolute inset-0 origin-left transition-colors duration-500",
          done ? "bg-emerald-600" : "bg-[#F4532E]",
          cancelled && "bg-zinc-400 dark:bg-zinc-500"
        )}
        initial={false}
        transition={{ duration: 0.18, ease: "linear" }}
      />
    </motion.div>
  );
}

function Tick({ show }: { show: boolean }) {
  return (
    <motion.span
      animate={{ width: show ? 17 : 0, opacity: show ? 1 : 0 }}
      className="inline-flex shrink-0 overflow-hidden text-[#D63F1B] max-sm:hidden dark:text-[#FF7A5A]"
      initial={false}
      transition={{ duration: 0.3, ease: EASE_OUT }}
    >
      <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
    </motion.span>
  );
}
