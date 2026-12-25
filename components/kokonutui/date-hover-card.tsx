"use client";

/**
 * @author: @dorianbaffier
 * @description: Date Hover Card
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { PreviewCard } from "@base-ui/react/preview-card";
import { Check } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { type ComponentProps, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
}

const HOUR = 34;
const VISIBLE = 5;
const HOUR_MS = 3_600_000;

function span(hours: number) {
  const minutes = Math.round(hours * 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return minutes % 60
    ? `${Math.floor(minutes / 60)} h ${minutes % 60} min`
    : `${minutes / 60} h`;
}

/** What stands in the way, or how long until the next thing. */
function verdict(event: CalendarEvent, events: CalendarEvent[]) {
  const clash = events.find(
    (other) => other.start < event.end && other.end > event.start
  );
  if (clash) {
    const over =
      Math.min(clash.end.getTime(), event.end.getTime()) -
      Math.max(clash.start.getTime(), event.start.getTime());
    return {
      free: false,
      text: `Overlaps ${clash.title} by ${span(over / HOUR_MS)}`,
    };
  }
  const next = events
    .filter((other) => other.start >= event.end)
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  if (!next) {
    return { free: true, text: "You’re free, and nothing comes after" };
  }
  const gap = (next.start.getTime() - event.end.getTime()) / HOUR_MS;
  return {
    free: true,
    text: gap
      ? `You’re free, with ${span(gap)} before ${next.title}`
      : `You’re free, right up to ${next.title}`,
  };
}

const at = (day: number, hour: number, minute = 0) =>
  new Date(2027, 0, day, hour, minute);

const CALL: CalendarEvent = {
  title: "Call with Jonas",
  start: at(7, 15),
  end: at(7, 16),
};
const EVENTS: CalendarEvent[] = [
  { title: "Lunch", start: at(7, 12, 30), end: at(7, 13, 45) },
  { title: "Design review", start: at(7, 16, 30), end: at(7, 17, 30) },
  { title: "Photo selection", start: at(8, 9, 30), end: at(8, 11) },
  { title: "Lunch", start: at(8, 12, 30), end: at(8, 13, 30) },
];

export interface DateHoverCardProps
  extends Omit<ComponentProps<typeof PreviewCard.Trigger>, "onClick"> {
  /** The time someone proposed. */
  event?: CalendarEvent;
  /** What is already in the calendar. Other days are left out. */
  events?: CalendarEvent[];
  added?: boolean;
  defaultAdded?: boolean;
  onAddedChange?: (added: boolean) => void;
  /** For the day and the hours in the card. */
  locale?: string;
}

export function DateHoverCard({
  event = CALL,
  events = EVENTS,
  added: controlled,
  defaultAdded = false,
  onAddedChange,
  locale = "en-US",
  href = "#",
  children = "Thursday at 3 pm",
  className,
  ...props
}: DateHoverCardProps) {
  // A finger can't hover, so the first tap opens the card and the next follows
  // the link.
  const [open, setOpen] = useState(false);
  const touch = useRef(false);
  const [local, setLocal] = useState(defaultAdded);
  const added = controlled ?? local;
  const toggle = () => {
    setLocal(!added);
    onAddedChange?.(!added);
  };

  const midnight = new Date(event.start);
  midnight.setHours(0, 0, 0, 0);
  const hourOf = (date: Date) =>
    (date.getTime() - midnight.getTime()) / HOUR_MS;
  const from = Math.min(
    24 - VISIBLE,
    Math.max(0, Math.floor(hourOf(event.start) - 1.5))
  );
  const hours = Array.from({ length: VISIBLE }, (_, index) => from + index);
  const box = ({ start, end }: CalendarEvent) => ({
    top: (hourOf(start) - from) * HOUR + 1,
    height: ((end.getTime() - start.getTime()) / HOUR_MS) * HOUR - 2,
  });
  const shown = events.filter(
    ({ start, end }) => hourOf(end) > from && hourOf(start) < from + VISIBLE
  );
  const { free, text } = verdict(event, shown);
  const hourLabel = (hour: number) => {
    const date = new Date(midnight);
    date.setHours(hour);
    return date.toLocaleTimeString(locale, { hour: "numeric" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <PreviewCard.Root
        onOpenChange={(next, { reason }) => {
          // A tap also sends fake mouse events, which would close the card.
          if (
            !touch.current ||
            (reason !== "trigger-hover" && reason !== "trigger-focus")
          ) {
            setOpen(next);
          }
        }}
        open={open}
      >
        <PreviewCard.Trigger
          className={cn(
            "whitespace-nowrap rounded font-medium text-zinc-900 underline decoration-[1.5px] underline-offset-[5px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-50",
            added
              ? "decoration-violet-500"
              : "decoration-zinc-400 decoration-dashed hover:decoration-violet-500 data-popup-open:decoration-violet-500 dark:decoration-zinc-500",
            className
          )}
          delay={350}
          href={href}
          onClick={(event) => {
            if (href === "#" || (touch.current && !open)) {
              event.preventDefault();
            }
            if (touch.current) {
              setOpen(true);
            }
          }}
          onPointerDown={(event) => {
            touch.current = event.pointerType === "touch";
          }}
          {...props}
        >
          {children}
        </PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner
            className="z-50"
            collisionPadding={12}
            sideOffset={8}
          >
            <PreviewCard.Popup className="w-72 origin-(--transform-origin) rounded-3xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_20px_48px_-16px_rgb(0_0_0/0.28)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_20px_48px_-16px_rgb(0_0_0/0.8)]">
              <p className="px-3 pt-2.5 pb-2 font-semibold text-sm">
                {event.start.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <div
                className="relative overflow-hidden rounded-2xl bg-zinc-50 dark:bg-zinc-800/50"
                style={{ height: VISIBLE * HOUR }}
              >
                {hours.map((hour) => (
                  <span
                    className="absolute inset-x-0 border-zinc-200/80 border-t first:border-t-0 dark:border-zinc-700/60"
                    key={hour}
                    style={{ top: (hour - from) * HOUR }}
                  >
                    <span className="absolute top-1 left-3 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                      {hourLabel(hour)}
                    </span>
                  </span>
                ))}
                {shown.map((other) => (
                  <span
                    className="absolute right-2 left-16 overflow-hidden rounded-lg bg-zinc-200 py-1 pr-2 pl-3 font-medium text-xs text-zinc-600 before:absolute before:inset-y-1 before:left-1 before:w-[2px] before:rounded-full before:bg-zinc-400 dark:bg-zinc-700 dark:text-zinc-300"
                    key={other.start.getTime()}
                    style={box(other)}
                  >
                    {other.title}
                  </span>
                ))}
                {/* The new one drops into the gap, or onto what's in its way. */}
                <motion.span
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "absolute right-2 truncate rounded-lg px-2 py-1 font-medium text-xs transition-[background-color,color] duration-200",
                    free ? "left-16" : "left-28",
                    added
                      ? "bg-violet-600 text-white"
                      : "border-[1.5px] border-violet-500 border-dashed bg-violet-100/90 text-violet-800 dark:bg-violet-950/90 dark:text-violet-200"
                  )}
                  initial={{ opacity: 0, y: -14 }}
                  style={box(event)}
                  transition={{
                    type: "spring",
                    duration: 0.5,
                    bounce: 0.25,
                    delay: 0.08,
                    opacity: { duration: 0.15, delay: 0.08 },
                  }}
                >
                  {event.title}
                  <span className="ml-1 font-normal tabular-nums opacity-80">
                    {event.start.toLocaleTimeString(locale, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </motion.span>
              </div>
              <div className="px-2 pt-3 pb-2">
                <p className="flex gap-2 px-1 text-[13px] leading-[18px]">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1.5 size-1.5 shrink-0 rounded-full",
                      free ? "bg-emerald-500" : "bg-red-500"
                    )}
                  />
                  <span className="text-pretty text-zinc-700 dark:text-zinc-200">
                    {text}
                  </span>
                </p>
                <button
                  className={cn(
                    "mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl font-medium text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400",
                    added
                      ? "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200"
                      : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                  )}
                  onClick={toggle}
                  type="button"
                >
                  {added && <Check aria-hidden="true" className="size-4" />}
                  {added && "In your calendar"}
                  {!added && (free ? "Add to calendar" : "Add anyway")}
                </button>
              </div>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    </MotionConfig>
  );
}

const FRIDAY: CalendarEvent = {
  title: "Call with Jonas",
  start: at(8, 10, 30),
  end: at(8, 11, 30),
};

/** A message that offers two times, one free and one that clashes. */
export default function DateHoverCardDemo({
  className,
  ...props
}: Omit<ComponentProps<"div">, "children">) {
  return (
    <div
      className={cn(
        "max-w-sm rounded-[22px] rounded-bl-md bg-zinc-100 px-4 py-3 text-left text-[16px] text-zinc-700 leading-7 dark:bg-zinc-800 dark:text-zinc-300",
        className
      )}
      {...props}
    >
      Could we talk about the lease <DateHoverCard />? If not,{" "}
      <DateHoverCard event={FRIDAY}>Friday at 10:30</DateHoverCard> works for me
      too.
    </div>
  );
}
