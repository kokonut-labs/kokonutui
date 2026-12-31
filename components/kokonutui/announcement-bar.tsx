"use client";

/**
 * @author: @kokonutui
 * @description: Announcement Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowRight, ChevronDown, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Unfolds: one line by default. Opening it unrolls the news itself, with a
 * drawing that plays the feature, instead of sending people to a blog post.
 * Closing it isn't losing it: the bar folds into a small "New" in the header.
 */

export interface AnnouncementBarProps
  extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The small label. It becomes `AnnouncementBadge` when the bar closes. */
  label?: string;
  title?: string;
  /** Used instead of `title` on phones. */
  shortTitle?: string;
  heading?: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** The drawing beside the text once the bar is open. */
  children?: ReactNode;
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const UNROLL = { duration: 0.45, ease: [0.32, 0.72, 0, 1] } as const;
const BADGE = "announcement-badge";
const BADGE_CLASS =
  "shrink-0 rounded-full bg-[#C6F36B] px-2 py-0.5 font-semibold text-[#0E3B2E] text-[12px]";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export default function AnnouncementBar({
  label = "New",
  title = "Shared calendars find the free hour for you",
  shortTitle = "Shared calendars are here",
  heading = "Put two weeks side by side. Tandem finds the gap.",
  body = "Share a calendar with anyone, even outside your team. They see when you are busy, never why.",
  actionLabel = "Share a calendar",
  onAction,
  children = <TwoWeeks />,
  visible: given,
  onVisibleChange,
  className,
  ...props
}: AnnouncementBarProps) {
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useId();
  const visible = given ?? !closed;

  const dismiss = () => {
    setClosed(true);
    setOpen(false);
    onVisibleChange?.(false);
  };

  return (
    <MotionConfig reducedMotion="user" transition={UNROLL}>
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            animate={{ height: "auto" }}
            className="w-full overflow-hidden"
            exit={{ height: 0 }}
            initial={{ height: 0 }}
            key="bar"
          >
            <section
              aria-label="Announcement"
              {...props}
              className={cn(
                "bg-[#0E3B2E] text-white dark:bg-[#12483A]",
                className
              )}
            >
              <div className="relative flex h-12 items-center">
                <button
                  aria-controls={panel}
                  aria-expanded={open}
                  className="group flex h-full min-w-0 flex-1 items-center gap-3 pr-2 pl-5 text-left text-[14px] outline-hidden focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset"
                  onClick={() => setOpen((o) => !o)}
                  type="button"
                >
                  <motion.span className={BADGE_CLASS} layoutId={BADGE}>
                    {label}
                  </motion.span>
                  <span className="truncate font-medium">
                    <span className="max-sm:hidden">{title}</span>
                    <span className="sm:hidden">{shortTitle}</span>
                  </span>
                  <span className="ml-auto flex shrink-0 items-center gap-1 text-white/75 transition-colors duration-150 group-hover:text-white">
                    <span className="max-sm:hidden">
                      {open ? "Close" : "See how"}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-4 transition-transform duration-300",
                        open && "rotate-180"
                      )}
                    />
                  </span>
                </button>
                <button
                  aria-label="Dismiss"
                  className="relative mr-3 flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 outline-hidden transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
                  onClick={dismiss}
                  type="button"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    animate={{ height: "auto" }}
                    className="overflow-hidden"
                    exit={{ height: 0 }}
                    id={panel}
                    initial={{ height: 0 }}
                  >
                    <div className="grid gap-6 px-5 pt-3 pb-6 sm:grid-cols-[1fr_300px] sm:gap-8">
                      <div className="flex flex-col items-start">
                        <p className="max-w-[34ch] text-balance font-semibold text-[22px] leading-7 tracking-[-0.02em]">
                          {heading}
                        </p>
                        <p className="mt-2 max-w-[42ch] text-[14px] text-white/75 leading-[21px]">
                          {body}
                        </p>
                        <button
                          className="group mt-5 flex h-10 items-center gap-1.5 rounded-full bg-white pr-3.5 pl-4 font-medium text-[#0E3B2E] text-[14px] outline-hidden transition-colors duration-150 hover:bg-[#E9F7D0] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E3B2E] sm:mt-auto"
                          onClick={onAction}
                          type="button"
                        >
                          {actionLabel}
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                          />
                        </button>
                      </div>
                      {children}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

/**
 * Put this in your header while the bar is closed. The label flies over from
 * the bar, and pressing it brings the news back.
 */
export function AnnouncementBadge({
  label = "New",
  className,
  ...props
}: ComponentProps<"button"> & { label?: string }) {
  return (
    <MotionConfig reducedMotion="user" transition={UNROLL}>
      <button
        aria-label="Show the announcement again"
        {...props}
        className={cn(
          "relative flex items-center rounded-full outline-hidden after:absolute after:-inset-2.5 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
          className
        )}
        type="button"
      >
        <motion.span className={BADGE_CLASS} layoutId={BADGE}>
          {label}
        </motion.span>
      </button>
    </MotionConfig>
  );
}

// [day, start hour, hours] for each person. Thursday 14:00 is free for both.
const YOURS = [
  [0, 9, 2],
  [0, 13, 3],
  [1, 10, 3],
  [2, 9, 4],
  [2, 14, 2],
  [3, 9, 3],
  [4, 11, 4],
];
const THEIRS = [
  [0, 11, 2],
  [1, 9, 1],
  [1, 13, 3],
  [2, 13, 1],
  [3, 12, 2],
  [3, 15, 1],
  [4, 9, 2],
  [4, 15, 1],
];
const HOUR = 15;

/** Two people's weeks slide over each other, and the shared gap lights up. */
function TwoWeeks() {
  return (
    <div
      aria-label="Your week and Ada's week laid over each other. You are both free on Thursday at 2 pm."
      className="rounded-2xl bg-black/20 p-3"
      role="img"
    >
      <div className="grid grid-cols-5 text-center text-[12px] text-white/70">
        {DAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div
        className="relative mt-2 overflow-hidden"
        style={{ height: HOUR * 7 }}
      >
        {[1, 2, 3, 4].map((i) => (
          <span
            className="absolute inset-y-0 w-px bg-white/10"
            key={i}
            style={{ left: `${i * 20}%` }}
          />
        ))}
        <Week blocks={YOURS} className="bg-[#C6F36B]" from={-36} />
        <Week blocks={THEIRS} className="bg-[#7FC8B0]" from={36} />
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="absolute flex items-center justify-center rounded-[5px] bg-white font-semibold text-[#0E3B2E] text-[12px] tabular-nums"
          initial={{ opacity: 0, scale: 0.9 }}
          style={{
            left: "calc(60% + 2px)",
            width: "calc(20% - 4px)",
            top: 5 * HOUR - 3,
            height: HOUR + 6,
          }}
          transition={{ duration: 0.3, delay: 0.75, ease: EASE_OUT }}
        >
          14:00
        </motion.span>
      </div>
      <div className="mt-2.5 flex items-center gap-4 text-[12.5px] text-white/80">
        <Key className="bg-[#C6F36B]">You</Key>
        <Key className="bg-[#7FC8B0]">Ada</Key>
        <Key className="bg-white">Both free</Key>
      </div>
    </div>
  );
}

function Week({
  blocks,
  className,
  from,
}: {
  blocks: number[][];
  className: string;
  from: number;
}) {
  return (
    <motion.div
      animate={{ x: 0, opacity: 1 }}
      className="absolute inset-0"
      initial={{ x: from, opacity: 0 }}
      transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT }}
    >
      {blocks.map(([day, start, hours]) => (
        <span
          className={cn("absolute rounded-[5px]", className)}
          key={`${day}-${start}`}
          style={{
            left: `calc(${day * 20}% + 2px)`,
            width: "calc(20% - 4px)",
            top: (start - 9) * HOUR + 1,
            height: hours * HOUR - 2,
          }}
        />
      ))}
    </motion.div>
  );
}

function Key({ className, children }: { className: string; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-[3px]", className)} />
      {children}
    </span>
  );
}
