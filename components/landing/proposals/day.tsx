"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { INK, SOFT } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Exhibit, More, PAGE, Pitch, type Shown, TITLE } from "./kit";

interface Hour {
  time: string;
  title: string;
  /** After dark, the page is too. */
  night?: boolean;
  parts: (Shown & { wide?: boolean })[];
}

const HOURS: Hour[] = [
  {
    time: "07:00",
    title: "Get up",
    parts: [
      { name: "weather-card", room: 440 },
      { name: "wheel-picker", room: 440 },
    ],
  },
  {
    time: "08:20",
    title: "Catch the flight",
    parts: [
      { name: "checkbox", room: 342 },
      { name: "boarding-pass", room: 342 },
    ],
  },
  {
    time: "10:00",
    title: "Get to work",
    parts: [
      { name: "kanban-board", room: 536, wide: true },
      { name: "event-calendar", room: 569 },
      { name: "ai-schedule", room: 524 },
    ],
  },
  {
    time: "13:00",
    title: "Make lunch",
    parts: [
      { name: "ai-vision", room: 549 },
      { name: "pomodoro-timer", room: 388 },
    ],
  },
  {
    time: "15:30",
    title: "Check the numbers",
    parts: [
      { name: "bar-chart", room: 498 },
      { name: "line-chart", room: 410 },
    ],
  },
  {
    time: "18:00",
    title: "Buy the chair",
    parts: [
      {
        name: "ai-product-picks",
        room: 532,
        props: { prompt: "A chair for reading, under $300" },
      },
      { name: "product-card", room: 532 },
    ],
  },
  {
    time: "20:00",
    title: "Go out",
    night: true,
    parts: [
      { name: "ai-recovery", room: 427 },
      { name: "event-card", room: 215 },
    ],
  },
  {
    time: "21:40",
    title: "Stay in",
    night: true,
    parts: [
      { name: "ai-music", room: 457 },
      { name: "card-stack", room: 512 },
    ],
  },
  {
    time: "23:30",
    title: "Lights out",
    night: true,
    parts: [{ name: "pull-cord", room: 360 }],
  },
];

const LAST = HOURS.length - 1;

/**
 * 3. One day. The page runs from seven in the morning to lights out. The
 * clock flips as each hour reaches it, the page goes dark in the evening, and
 * the lamp at the end brings the morning back.
 */
export function Day() {
  const [hour, setHour] = useState(0);
  const [lamp, setLamp] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const over = hour > LAST;
  const now = HOURS[Math.min(hour, LAST)];
  const night = Boolean(now.night) && !(lamp || over);

  // The hour is the last one to have crossed the middle of the screen, and
  // the day is over once the whole list has.
  useEffect(() => {
    const read = () => {
      const el = list.current;
      if (!el) {
        return;
      }
      const middle = window.innerHeight / 2;
      let reached = 0;
      for (const [i, row] of Array.from(el.children).entries()) {
        if (row.getBoundingClientRect().top < middle) {
          reached = i;
        }
      }
      setHour(
        el.getBoundingClientRect().bottom < middle * 1.5 ? LAST + 1 : reached
      );
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  // On the body, so the header goes dark with the page.
  useEffect(() => {
    document.body.classList.toggle("dark", night);
    return () => document.body.classList.remove("dark");
  }, [night]);

  // With the lamp on it's morning, whatever the hour.
  const shown =
    lamp && now.night ? { ...now, time: "07:00", title: "Good morning" } : now;

  return (
    <div className="day bg-white pb-24 dark:bg-black">
      <section className={cn(PAGE, "pt-14 md:pt-24")}>
        <h1 className={cn(TITLE, "max-w-[1000px] lg:text-[88px]")}>
          UI and AI components for the apps people use all day.
        </h1>
        <div className="mt-9 flex flex-col items-start gap-x-12 gap-y-7 md:flex-row md:items-center">
          <Pitch />
          <PushActions align="start" />
        </div>
      </section>

      <div className={cn(PAGE, "mt-20 grid gap-x-12 md:mt-32 lg:grid-cols-12")}>
        <Clock hour={shown} />
        <ol
          className="flex flex-col gap-28 pt-10 md:gap-44 lg:col-span-8 lg:pt-0"
          ref={list}
        >
          {HOURS.map((item, i) => (
            <HourRow hour={item} key={item.time} last={i === LAST}>
              {item.parts.map(({ wide, ...part }) => (
                <Exhibit
                  {...part}
                  className={cn(
                    wide && "md:col-span-2",
                    i === LAST && "mx-auto w-full max-w-[288px] md:col-span-2"
                  )}
                  key={part.name}
                  props={
                    part.name === "pull-cord"
                      ? { defaultChecked: false, onCheckedChange: setLamp }
                      : part.props
                  }
                />
              ))}
            </HourRow>
          ))}
        </ol>
      </div>

      <div className={PAGE}>
        <More
          className="pt-32 md:pt-48"
          title="Good morning. Build something."
        />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

function Clock({ hour }: { hour: Hour }) {
  return (
    <div className="day-clock sticky top-16 z-20 -mx-5 flex items-center gap-4 bg-white px-5 py-3 sm:-mx-8 sm:px-8 lg:top-[34vh] lg:col-span-4 lg:mx-0 lg:block lg:self-start lg:bg-transparent lg:p-0 dark:bg-black lg:dark:bg-transparent">
      <Time value={hour.time} />
      <p
        className={cn(
          "font-medium text-[17px] tracking-[-0.02em] lg:mt-6 lg:text-[26px]",
          INK
        )}
      >
        {hour.title}
      </p>
      <p className={cn("mt-1 hidden text-[15px] lg:block", SOFT)}>
        {hour.parts.length === 1
          ? "One component. Pull the cord."
          : `${hour.parts.length} components, all live`}
      </p>
    </div>
  );
}

/** The time in big figures. Only the ones that change roll over. */
function Time({ value }: { value: string }) {
  const reduced = useReducedMotion();
  return (
    <p
      className={cn(
        "flex font-semibold text-[34px] tabular-nums leading-none tracking-[-0.05em] lg:text-[96px] xl:text-[112px]",
        INK
      )}
    >
      <span className="sr-only">{value}</span>
      {value.split("").map((figure, i) => (
        <span
          aria-hidden
          className="relative inline-flex overflow-y-clip py-[0.04em]"
          // biome-ignore lint/suspicious/noArrayIndexKey: a figure is its place in the time
          key={i}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduced ? 0 : "-100%", opacity: 0 }}
              initial={{ y: reduced ? 0 : "100%", opacity: 0 }}
              key={figure}
              transition={{
                type: "spring",
                duration: 0.55,
                bounce: 0.1,
                delay: i * 0.03,
              }}
            >
              {figure}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </p>
  );
}

/** One hour's parts. */
function HourRow({
  hour,
  last,
  children,
}: {
  hour: Hour;
  last: boolean;
  children: ReactNode;
}) {
  return (
    <li
      aria-label={`${hour.time}, ${hour.title}`}
      className={cn(
        "grid items-end gap-x-10 gap-y-14 md:grid-cols-2",
        // Room to stay in the dark a while.
        last && "min-h-[90vh] content-center"
      )}
    >
      {children}
    </li>
  );
}
