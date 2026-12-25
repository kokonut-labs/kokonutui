"use client";

import { ArrowRight, Check, Lock, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { PageSketch } from "./page-sketch";

/**
 * Launch week: one bar for five days of news. Each day is a tile; the open
 * one slides wide to say what shipped, today leads, and the next day keeps a
 * countdown behind its lock, so people have a reason to come back.
 */

interface LaunchDay {
  day: string;
  title: string;
  tile: string;
  ink: string;
}

const DAYS: LaunchDay[] = [
  {
    day: "Mon",
    title: "Voice notes in every thread",
    tile: "bg-[#FF8A5B]",
    ink: "text-[#3D1300]",
  },
  {
    day: "Tue",
    title: "Files up to 50 GB",
    tile: "bg-[#8ED1B2]",
    ink: "text-[#0A3322]",
  },
  {
    day: "Wed",
    title: "Tandem for iPad",
    tile: "bg-[#9DB8FF]",
    ink: "text-[#0C1F57]",
  },
  { day: "Thu", title: "", tile: "bg-white/10", ink: "text-white/80" },
  { day: "Fri", title: "", tile: "bg-white/10", ink: "text-white/80" },
];
const TODAY = 2;
const SLIDE = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DEMO_LEFT_S = 5 * 3600 + 12 * 60 + 48;

const pad = (n: number) => String(n).padStart(2, "0");

export function BannerLaunchWeekDemo() {
  const [open, setOpen] = useState(TODAY);
  const [visible, setVisible] = useState(true);
  const [left, setLeft] = useState(DEMO_LEFT_S);
  const [reminded, setReminded] = useState(false);

  useEffect(() => {
    const id = window.setInterval(
      () => setLeft((s) => Math.max(s - 1, 0)),
      1000
    );
    return () => window.clearInterval(id);
  }, []);

  const countdown = `${pad(Math.floor(left / 3600))}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;

  return (
    <MotionConfig reducedMotion="user" transition={SLIDE}>
      <PageSketch
        bar={
          <AnimatePresence initial={false}>
            {visible && (
              <motion.section
                animate={{ height: "auto" }}
                aria-label="Launch week"
                className="overflow-hidden bg-[#17171A] text-white dark:bg-black"
                exit={{ height: 0 }}
                initial={{ height: 0 }}
              >
                <div className="flex items-center gap-2 p-2 sm:gap-3 sm:pl-5">
                  <span className="shrink-0 font-semibold text-[14px] tracking-[-0.01em] max-md:hidden">
                    Launch week
                  </span>
                  <ul className="flex h-10 min-w-0 flex-1 gap-1">
                    {DAYS.map((item, i) => (
                      <DayTile
                        countdown={countdown}
                        index={i}
                        item={item}
                        key={item.day}
                        onOpen={() => setOpen(i)}
                        onRemind={() => setReminded((r) => !r)}
                        open={open === i}
                        reminded={reminded}
                      />
                    ))}
                  </ul>
                  <button
                    aria-label="Dismiss"
                    className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-white/65 outline-hidden transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
                    onClick={() => setVisible(false)}
                    type="button"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <div className="px-2 pb-2 sm:hidden">
                  <div
                    className={cn(
                      "flex h-10 items-center gap-2 rounded-xl pr-1.5 pl-3 text-[14px] transition-colors duration-300",
                      DAYS[open].tile,
                      DAYS[open].ink
                    )}
                  >
                    <DayDetail
                      index={open}
                      label={labelFor(open, countdown)}
                      onRemind={() => setReminded((r) => !r)}
                      reminded={reminded}
                    />
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        }
        nav={
          <>
            {!visible && (
              <button
                className="relative font-medium outline-hidden after:absolute after:-inset-2.5 hover:underline focus-visible:underline"
                onClick={() => {
                  setVisible(true);
                  setOpen(TODAY);
                }}
                type="button"
              >
                Launch week
              </button>
            )}
            <span className="font-medium">Sign in</span>
          </>
        }
      />
    </MotionConfig>
  );
}

function labelFor(index: number, countdown: string) {
  if (index === TODAY + 1) {
    return `Next one in ${countdown}`;
  }
  return index > TODAY ? "A surprise, on Friday" : DAYS[index].title;
}

/** What a day says once it is open. Inside its tile, or under the row on phones. */
function DayDetail({
  index,
  label,
  reminded,
  onRemind,
}: {
  index: number;
  label: string;
  reminded: boolean;
  onRemind: () => void;
}) {
  return (
    <>
      <span className="min-w-0 flex-1 truncate font-medium tabular-nums">
        {label}
      </span>
      {index > TODAY ? (
        <button
          aria-pressed={reminded}
          className="relative z-20 flex h-7 shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 font-medium text-[13px] text-white outline-hidden transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
          onClick={onRemind}
          type="button"
        >
          {reminded && <Check aria-hidden="true" className="size-3.5" />}
          {reminded ? "Reminder set" : "Remind me"}
        </button>
      ) : (
        <a
          className="relative z-20 flex h-7 shrink-0 items-center gap-1 rounded-lg bg-black/12 px-2.5 font-medium text-[13px] outline-hidden transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-black/20 focus-visible:ring-2 focus-visible:ring-black/60"
          href="#read"
          onClick={(e) => e.preventDefault()}
        >
          {index === TODAY ? "Try it today" : "Read"}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </>
  );
}

function DayTile({
  item,
  index,
  open,
  countdown,
  reminded,
  onOpen,
  onRemind,
}: {
  item: LaunchDay;
  index: number;
  open: boolean;
  countdown: string;
  reminded: boolean;
  onOpen: () => void;
  onRemind: () => void;
}) {
  const locked = index > TODAY;
  const today = index === TODAY;
  const label = labelFor(index, countdown);
  let Mark = Check;
  if (locked) {
    Mark = Lock;
  }
  return (
    <motion.li
      animate={{ flexGrow: open ? 1 : 0 }}
      className={cn(
        "relative min-w-[52px] basis-[52px] overflow-hidden rounded-xl max-sm:min-w-0 max-sm:flex-1!",
        item.tile,
        item.ink
      )}
      initial={false}
    >
      <button
        aria-expanded={open}
        aria-label={`${item.day}, ${today ? "today, " : ""}${label}`}
        className={cn(
          "absolute inset-0 z-10 rounded-xl outline-hidden transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset",
          open ? "pointer-events-none" : "hover:bg-white/20"
        )}
        onClick={onOpen}
        type="button"
      />
      <div className="flex h-10 items-center gap-2.5 whitespace-nowrap">
        <span className="flex w-[52px] shrink-0 items-center justify-center gap-1 font-semibold text-[13px] max-sm:w-full">
          {item.day}
        </span>
        <AnimatePresence initial={false}>
          {open && (
            <motion.span
              animate={{ opacity: 1, x: 0 }}
              className="absolute inset-y-0 right-1.5 left-[52px] flex items-center gap-2 text-[14px] max-sm:hidden"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT }}
            >
              <DayDetail
                index={index}
                label={label}
                onRemind={onRemind}
                reminded={reminded}
              />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {!(open || today) && (
        <Mark
          aria-hidden="true"
          className="absolute right-1 bottom-1 size-2.5 opacity-60"
          strokeWidth={3}
        />
      )}
    </motion.li>
  );
}
