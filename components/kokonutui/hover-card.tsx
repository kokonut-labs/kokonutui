"use client";

/**
 * @author: @dorianbaffier
 * @description: Hover Card
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { PreviewCard } from "@base-ui/react/preview-card";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** A Notionists face by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=128&backgroundColor=e5e5e5)`;

export interface Person {
  name: string;
  role: string;
  city: string;
  /** IANA time zone, such as Asia/Seoul. */
  timeZone: string;
  /** Working hours in their own time, 24-hour clock. */
  hours: [start: number, end: number];
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const DAY = 24 * 60;

/** Minutes since midnight in a time zone. No zone means the reader's own. */
function minutesIn(date: Date, timeZone?: string) {
  const [hour, minute] = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  })
    .format(date)
    .split(":");
  return Number(hour) * 60 + Number(minute);
}

function clock(minutes: number) {
  const wrapped = ((Math.round(minutes) % DAY) + DAY) % DAY;
  const hour = String(Math.floor(wrapped / 60)).padStart(2, "0");
  return `${hour}:${String(wrapped % 60).padStart(2, "0")}`;
}

function span(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) {
    return `${rest} min`;
  }
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Handles a shift that runs past midnight, such as 22 to 6. */
function isWorking(minutes: number, [start, end]: Person["hours"]) {
  const hour = minutes / 60;
  return start < end
    ? hour >= start && hour < end
    : hour >= start || hour < end;
}

function statusAt(minutes: number, hours: Person["hours"]) {
  const [start, end] = hours;
  if (isWorking(minutes, hours)) {
    return `At work for another ${span((end * 60 - minutes + DAY) % DAY)}`;
  }
  return `Back in ${span((start * 60 - minutes + DAY) % DAY)}`;
}

function PersonCard({
  person,
  onMessage,
}: {
  person: Person;
  onMessage?: (person: Person) => void;
}) {
  // The card only mounts on hover, so reading the clock here is safe.
  const [now] = useState(() => new Date());
  const [scrub, setScrub] = useState<number | null>(null);
  const theirs = minutesIn(now, person.timeZone);
  const ahead = theirs - minutesIn(now);
  const shown = scrub ?? theirs;
  const working = isWorking(shown, person.hours);

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    // Quarter hours are as fine as anyone plans.
    setScrub(Math.min(DAY - 15, Math.round((at * DAY) / 15) * 15));
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-zinc-200 font-medium text-sm text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200"
        >
          {person.name
            .split(" ")
            .map((part) => part[0])
            .join("")}
          <span
            className="absolute inset-0 bg-center bg-cover"
            style={{ backgroundImage: face(person.name) }}
          />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-semibold text-[15px] tracking-[-0.01em]">
            {person.name}
          </p>
          <p className="mt-1 truncate text-[13px] text-zinc-500 dark:text-zinc-400">
            {person.role}
          </p>
        </div>
        <button
          className="h-8 rounded-[10px] bg-zinc-900 px-3 font-medium text-[13px] text-white transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
          onClick={() => onMessage?.(person)}
          type="button"
        >
          Message
        </button>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-[13px] text-zinc-600 dark:text-zinc-300">
          <span className="font-semibold text-xl text-zinc-900 tabular-nums tracking-[-0.02em] dark:text-zinc-50">
            {clock(shown)}
          </span>{" "}
          in {person.city}
        </p>
        <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          {scrub === null ? "Now" : `${clock(shown - ahead)} for you`}
        </p>
      </div>

      {/* Their day. Move along it to compare any hour with yours. */}
      <div
        aria-hidden="true"
        className="relative mt-2 flex h-9 cursor-ew-resize touch-none items-stretch gap-[2px]"
        onPointerDown={track}
        onPointerLeave={() => setScrub(null)}
        onPointerMove={track}
      >
        {HOURS.map((hour) => {
          const on = isWorking(hour * 60, person.hours);
          return (
            <span
              className={cn(
                "my-1 flex-1 rounded-[3px]",
                on
                  ? "bg-emerald-500 dark:bg-emerald-500"
                  : "bg-zinc-200 dark:bg-zinc-700"
              )}
              key={hour}
            />
          );
        })}
        <motion.span
          animate={{ left: `${(shown / DAY) * 100}%` }}
          className="absolute inset-y-0 -ml-px w-[3px] rounded-full bg-zinc-900 shadow-[0_0_0_2px_white] dark:bg-white dark:shadow-[0_0_0_2px_#18181b]"
          initial={false}
          transition={
            scrub === null
              ? { type: "spring", duration: 0.4, bounce: 0.1 }
              : { duration: 0 }
          }
        />
      </div>

      <div
        aria-hidden="true"
        className="mt-0.5 flex justify-between text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400"
      >
        {[0, 6, 12, 18, 24].map((hour) => (
          <span
            className="flex w-0 justify-center first:justify-start last:justify-end"
            key={hour}
          >
            {hour}
          </span>
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full",
            working ? "bg-emerald-500" : "bg-zinc-400"
          )}
        />
        {statusAt(shown, person.hours)}
      </p>
    </>
  );
}

const MAYA: Person = {
  name: "Maya Ortega",
  role: "Brand designer",
  city: "Lisbon",
  timeZone: "Europe/Lisbon",
  hours: [9, 18],
};

export interface HoverCardProps
  extends Omit<ComponentProps<typeof PreviewCard.Trigger>, "onClick"> {
  person?: Person;
  onMessage?: (person: Person) => void;
}

export default function HoverCard({
  person = MAYA,
  onMessage,
  href = "#",
  children = `@${person.name}`,
  className,
  ...props
}: HoverCardProps) {
  // A finger can't hover, so the first tap opens the card and the next follows
  // the link.
  const [open, setOpen] = useState(false);
  const touch = useRef(false);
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
            "rounded-md bg-emerald-500/12 px-1 py-0.5 font-medium text-emerald-800 transition-colors duration-150 hover:bg-emerald-500/20 focus-visible:ring-2 focus-visible:ring-emerald-500 data-popup-open:bg-emerald-500/20 dark:text-emerald-300",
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
            align="start"
            className="z-50"
            collisionPadding={12}
            sideOffset={8}
          >
            <PreviewCard.Popup className="w-[min(320px,calc(100vw-1.5rem))] origin-(--transform-origin) rounded-3xl bg-white p-4 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_20px_48px_-16px_rgb(0_0_0/0.28)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_20px_48px_-16px_rgb(0_0_0/0.8)]">
              <PersonCard onMessage={onMessage} person={person} />
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    </MotionConfig>
  );
}
