"use client";

import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { INK } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Live, More, Name, PAGE, Pitch, type Shown, TITLE } from "./kit";

interface Column {
  /** Where it starts (px): the outer columns stand beside the headline. */
  top: number;
  /** How far it drifts up over the page's scroll (px). */
  drift: number;
  parts: Shown[];
}

const COLUMNS: Column[] = [
  {
    top: 0,
    drift: 260,
    parts: [
      { name: "product-card", room: 510 },
      { name: "ai-translate", room: 400 },
      { name: "color-picker", room: 432 },
      { name: "receipt-printer", room: 480 },
    ],
  },
  {
    top: 520,
    drift: 120,
    parts: [
      { name: "weather-card", room: 430 },
      { name: "ai-checkout", room: 480 },
      { name: "bar-chart", room: 498 },
    ],
  },
  {
    top: 600,
    drift: 0,
    parts: [
      { name: "ai-image-generator", room: 420 },
      { name: "event-calendar", room: 540 },
      { name: "scratch-card", room: 329 },
    ],
  },
  {
    top: 520,
    drift: 120,
    parts: [
      { name: "ai-voice-agent", room: 403 },
      { name: "spending-ring", room: 440 },
      { name: "ai-product-picks", room: 390 },
    ],
  },
  {
    top: 0,
    drift: 260,
    parts: [
      { name: "ai-music", room: 440 },
      { name: "notification-center", room: 540 },
      { name: "pomodoro-timer", room: 388 },
      { name: "photo-filters", room: 440 },
    ],
  },
];

/**
 * 5. Arch. The wall comes up on both sides of the headline and closes under
 * it, edge to edge, so the first screen is already full of parts. Scrolling
 * moves the outer columns faster than the middle, and nothing moves by
 * itself.
 */
export function Arch() {
  const wall = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wall,
    offset: ["start start", "end end"],
  });
  const wide = useWide();

  return (
    <div className="overflow-x-clip pb-24">
      <div className="relative" ref={wall}>
        <section className="relative z-10 mx-auto flex max-w-[760px] flex-col items-center px-5 pt-14 text-center lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:max-w-[700px] lg:px-0 lg:pt-20 lg:*:pointer-events-auto">
          <h1
            className={cn(TITLE, "text-[clamp(40px,8vw,68px)] leading-[0.96]")}
          >
            UI and AI components for building apps.
          </h1>
          <Pitch className="mt-6" />
          <div className="mt-8">
            <PushActions />
          </div>
          {/* In the opening of the arch, so it's seen without scrolling. */}
          <KeptFreeBy className="mt-9" placement="kept-free-by" />
        </section>

        <div
          className={cn(
            "mt-16 grid grid-cols-1 gap-x-7 gap-y-14 px-5 sm:grid-cols-2 sm:px-8",
            "lg:mt-0 lg:flex lg:justify-center lg:px-0 lg:pt-6"
          )}
        >
          {COLUMNS.map((column) => (
            <Drift
              column={column}
              key={column.parts[0].name}
              progress={scrollYProgress}
              still={!wide}
            />
          ))}
        </div>
      </div>

      <div className={PAGE}>
        <More className="pt-28 md:pt-40" />
        <ProSection />
      </div>
    </div>
  );
}

function Drift({
  column: { top, drift, parts },
  progress,
  still,
}: {
  column: Column;
  progress: MotionValue<number>;
  still: boolean;
}) {
  const reduced = useReducedMotion();
  const y = useTransform(progress, [0, 1], [0, -drift]);
  return (
    <motion.div
      className="max-lg:!mt-0 flex min-w-0 flex-col gap-12 lg:w-[clamp(316px,21vw,380px)] lg:shrink-0"
      style={{ marginTop: top, y: still || reduced ? 0 : y }}
    >
      {parts.map((part) => (
        <figure className={INK} key={part.name}>
          <Live {...part} />
          <Name className="mt-4" name={part.name} />
        </figure>
      ))}
    </motion.div>
  );
}

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}
