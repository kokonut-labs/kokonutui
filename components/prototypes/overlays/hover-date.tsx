"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import { Check } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";

export interface CalendarEvent {
  title: string;
  /** Hours on a 24-hour clock, so 13.5 is 13:30. */
  start: number;
  end: number;
}

export interface Proposal extends CalendarEvent {
  day: string;
  /** What is already on that day. */
  events: CalendarEvent[];
}

const HOUR = 34;
const GAP_BEFORE = 1.5;
const VISIBLE = 5;

function time(hour: number) {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  return `${whole}:${String(minutes).padStart(2, "0")}`;
}

function span(hours: number) {
  const minutes = Math.round(hours * 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return minutes % 60
    ? `${Math.floor(minutes / 60)} h ${minutes % 60} min`
    : `${minutes / 60} h`;
}

function verdict(proposal: Proposal) {
  const clash = proposal.events.find(
    (event) => event.start < proposal.end && event.end > proposal.start
  );
  if (clash) {
    const over =
      Math.min(clash.end, proposal.end) - Math.max(clash.start, proposal.start);
    return { free: false, text: `Overlaps ${clash.title} by ${span(over)}` };
  }
  const next = proposal.events
    .filter((event) => event.start >= proposal.end)
    .sort((a, b) => a.start - b.start)[0];
  if (next) {
    return {
      free: true,
      text: `You’re free, with ${span(next.start - proposal.end)} before ${next.title}`,
    };
  }
  return { free: true, text: "You’re free, and nothing comes after" };
}

export interface DateHoverCardProps {
  proposal: Proposal;
  added?: boolean;
  onAdd?: () => void;
  children: ReactNode;
}

export function DateHoverCard({
  proposal,
  added = false,
  onAdd,
  children,
}: DateHoverCardProps) {
  const from = Math.max(0, Math.floor(proposal.start - GAP_BEFORE));
  const hours = Array.from({ length: VISIBLE }, (_, index) => from + index);
  const top = (hour: number) => (hour - from) * HOUR;
  const { free, text } = verdict(proposal);
  const shown = proposal.events.filter(
    (event) => event.end > from && event.start < from + VISIBLE
  );

  return (
    <MotionConfig reducedMotion="user">
      <PreviewCard.Root>
        <PreviewCard.Trigger
          className={cn(
            "whitespace-nowrap rounded font-medium text-zinc-900 underline decoration-[1.5px] underline-offset-[5px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-50",
            added
              ? "decoration-violet-500"
              : "decoration-zinc-400 decoration-dashed hover:decoration-violet-500 data-popup-open:decoration-violet-500 dark:decoration-zinc-500"
          )}
          delay={350}
          href="#"
          onClick={(event) => event.preventDefault()}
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
                {proposal.day}
              </p>
              <div
                className="relative overflow-hidden rounded-2xl bg-zinc-50 dark:bg-zinc-800/50"
                style={{ height: VISIBLE * HOUR }}
              >
                {hours.map((hour) => (
                  <span
                    className="absolute inset-x-0 border-zinc-200/80 border-t first:border-t-0 dark:border-zinc-700/60"
                    key={hour}
                    style={{ top: top(hour) }}
                  >
                    <span className="absolute top-1 left-3 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                      {hour}:00
                    </span>
                  </span>
                ))}
                {shown.map((event) => (
                  <span
                    className="absolute right-2 left-14 overflow-hidden rounded-lg bg-zinc-200 py-1 pr-2 pl-3 font-medium text-xs text-zinc-600 before:absolute before:inset-y-1 before:left-1 before:w-[2px] before:rounded-full before:bg-zinc-400 dark:bg-zinc-700 dark:text-zinc-300"
                    key={event.title}
                    style={{
                      top: top(event.start) + 1,
                      height: (event.end - event.start) * HOUR - 2,
                    }}
                  >
                    {event.title}
                  </span>
                ))}
                {/* The new one drops into the gap, or onto what's in its way. */}
                <motion.span
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "absolute right-2 truncate rounded-lg px-2 py-1 font-medium text-xs transition-[background-color,color] duration-200",
                    free ? "left-14" : "left-24",
                    added
                      ? "bg-violet-600 text-white"
                      : "border-[1.5px] border-violet-500 border-dashed bg-violet-100/90 text-violet-800 dark:bg-violet-950/90 dark:text-violet-200"
                  )}
                  initial={{ opacity: 0, y: -14 }}
                  style={{
                    top: top(proposal.start) + 1,
                    height: (proposal.end - proposal.start) * HOUR - 2,
                  }}
                  transition={{
                    type: "spring",
                    duration: 0.5,
                    bounce: 0.25,
                    delay: 0.08,
                    opacity: { duration: 0.15, delay: 0.08 },
                  }}
                >
                  {proposal.title}
                  <span className="ml-1 font-normal tabular-nums opacity-80">
                    {time(proposal.start)}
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
                  onClick={onAdd}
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

const THURSDAY: Proposal = {
  title: "Call with Jonas",
  day: "Thursday, January 7",
  start: 15,
  end: 16,
  events: [
    { title: "Lunch", start: 12.5, end: 13.75 },
    { title: "Design review", start: 16.5, end: 17.5 },
  ],
};
const FRIDAY: Proposal = {
  title: "Call with Jonas",
  day: "Friday, January 8",
  start: 10.5,
  end: 11.5,
  events: [
    { title: "Photo selection", start: 9.5, end: 11 },
    { title: "Lunch", start: 12.5, end: 13.5 },
  ],
};

export function HoverDateDemo() {
  const [added, setAdded] = useState<string | null>(null);
  const toggle = (id: string) => setAdded(added === id ? null : id);
  return (
    <div className="max-w-sm rounded-[22px] rounded-bl-md bg-zinc-100 px-4 py-3 text-[16px] text-zinc-700 leading-7 dark:bg-zinc-800 dark:text-zinc-300">
      Could we talk about the lease{" "}
      <DateHoverCard
        added={added === "thu"}
        onAdd={() => toggle("thu")}
        proposal={THURSDAY}
      >
        Thursday at 3 pm
      </DateHoverCard>
      ? If not,{" "}
      <DateHoverCard
        added={added === "fri"}
        onAdd={() => toggle("fri")}
        proposal={FRIDAY}
      >
        Friday at 10:30
      </DateHoverCard>{" "}
      works for me too.
    </div>
  );
}
