"use client";

/**
 * @author: @kokonutui
 * @description: Launch Week Banner
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowRight, Check, Lock, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Launch week: one bar for five days of news. Each day is a tile; the open
 * one slides wide to say what shipped, today leads, and the next day keeps a
 * countdown behind its lock, so people have a reason to come back.
 */

export interface LaunchDay {
  day: string;
  /** What shipped. Locked days never show it. */
  title: string;
  href?: string;
  /** Background classes of the tile. */
  tile: string;
  /** Text classes that read well on it. */
  ink: string;
}

export interface LaunchWeekBannerProps
  extends Omit<ComponentProps<"section">, "title" | "children"> {
  title?: string;
  days?: LaunchDay[];
  /** Index of today in `days`. Later days are locked. */
  today?: number;
  /** When the next day opens. Leave it out for the demo countdown. */
  nextAt?: Date;
  onRemind?: (reminded: boolean) => void;
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
}

const LOCKED = "bg-white/10";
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
  { day: "Thu", title: "", tile: LOCKED, ink: "text-white/80" },
  { day: "Fri", title: "", tile: LOCKED, ink: "text-white/80" },
];
const SLIDE = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DEMO_LEFT_S = 5 * 3600 + 12 * 60 + 48;

const pad = (n: number) => String(n).padStart(2, "0");

const clock = (s: number) =>
  `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;

export default function LaunchWeekBanner({
  title = "Launch week",
  days = DAYS,
  today = 2,
  nextAt,
  onRemind,
  visible: given,
  onVisibleChange,
  className,
  ...props
}: LaunchWeekBannerProps) {
  const [open, setOpen] = useState(today);
  const [closed, setClosed] = useState(false);
  const [left, setLeft] = useState(DEMO_LEFT_S);
  const [reminded, setReminded] = useState(false);
  const visible = given ?? !closed;
  const opensAt = nextAt?.getTime();

  useEffect(() => {
    const tick = () =>
      setLeft((s) =>
        opensAt === undefined
          ? Math.max(s - 1, 0)
          : Math.max(Math.ceil((opensAt - Date.now()) / 1000), 0)
      );
    if (opensAt !== undefined) {
      tick();
    }
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [opensAt]);

  const dismiss = () => {
    setClosed(true);
    setOpen(today);
    onVisibleChange?.(false);
  };
  const remind = () => {
    setReminded(!reminded);
    onRemind?.(!reminded);
  };
  const labels = days.map((item, i) => {
    if (i === today + 1) {
      return `Next one in ${clock(left)}`;
    }
    return i > today ? `Opens on ${item.day}` : item.title;
  });
  const detail = (i: number) => (
    <DayDetail
      href={days[i].href}
      label={labels[i]}
      locked={i > today}
      onRemind={remind}
      reminded={reminded}
      today={i === today}
    />
  );

  return (
    <MotionConfig reducedMotion="user" transition={SLIDE}>
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            animate={{ height: "auto" }}
            className="w-full overflow-hidden"
            exit={{ height: 0 }}
            initial={{ height: 0 }}
          >
            <section
              aria-label={title}
              {...props}
              className={cn(
                "@container bg-[#17171A] text-white dark:bg-black",
                className
              )}
            >
              <div className="flex items-center @2xl:gap-3 gap-2 p-2 @2xl:pl-5">
                <span className="@max-2xl:hidden shrink-0 font-semibold text-[14px] tracking-[-0.01em]">
                  {title}
                </span>
                <ul className="flex h-10 min-w-0 flex-1 gap-1">
                  {days.map((item, i) => (
                    <DayTile
                      item={item}
                      key={item.day}
                      label={labels[i]}
                      locked={i > today}
                      onOpen={() => setOpen(i)}
                      open={open === i}
                      today={i === today}
                    >
                      {detail(i)}
                    </DayTile>
                  ))}
                </ul>
                <button
                  aria-label="Dismiss"
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-white/65 outline-hidden transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
                  onClick={dismiss}
                  type="button"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="@xl:hidden px-2 pb-2">
                <div
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-xl pr-1.5 pl-3 text-[14px] transition-colors duration-300",
                    days[open].tile,
                    days[open].ink
                  )}
                >
                  {detail(open)}
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

/** What a day says once it is open. Inside its tile, or under the row on phones. */
function DayDetail({
  label,
  href = "#launch-week",
  locked,
  today,
  reminded,
  onRemind,
}: {
  label: string;
  href?: string;
  locked: boolean;
  today: boolean;
  reminded: boolean;
  onRemind: () => void;
}) {
  return (
    <>
      <span className="min-w-0 flex-1 truncate font-medium tabular-nums">
        {label}
      </span>
      {locked ? (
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
          href={href}
        >
          {today ? "Try it today" : "Read"}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </>
  );
}

function DayTile({
  item,
  label,
  open,
  locked,
  today,
  onOpen,
  children,
}: {
  item: LaunchDay;
  label: string;
  open: boolean;
  locked: boolean;
  today: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const Mark = locked ? Lock : Check;
  return (
    <motion.li
      animate={{ flexGrow: open ? 1 : 0 }}
      className={cn(
        "relative @max-xl:min-w-0 min-w-[52px] @max-xl:flex-1! basis-[52px] overflow-hidden rounded-xl",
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
        <span className="flex @max-xl:w-full w-[52px] shrink-0 items-center justify-center gap-1 font-semibold text-[13px]">
          {item.day}
        </span>
        <AnimatePresence initial={false}>
          {open && (
            <motion.span
              animate={{ opacity: 1, x: 0 }}
              className="absolute inset-y-0 right-1.5 left-[52px] flex @max-xl:hidden items-center gap-2 text-[14px]"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT }}
            >
              {children}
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
