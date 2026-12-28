"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { Fit } from "../home/live";
import { ProSection } from "../home/pro-section";
import { EASE_COLORS, FOCUS, INK } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import {
  Exhibit,
  Live,
  More,
  Name,
  PAGE,
  Pitch,
  type Shown,
  TITLE,
} from "./kit";

interface Scene {
  /** Finishes "for building". */
  app: string;
  label: string;
  color: string;
  /** Three columns at most, each a stack of parts. */
  columns: { width: number; parts: Shown[] }[];
}

const SCENES: Scene[] = [
  {
    app: "a shop.",
    label: "Shop",
    color: "text-[#D9480F] dark:text-[#FF7A45]",
    columns: [
      { width: 340, parts: [{ name: "product-card", room: 532 }] },
      {
        width: 400,
        parts: [{ name: "mini-cart", room: 420, props: { defaultOpen: true } }],
      },
      { width: 380, parts: [{ name: "ai-order-status", room: 402 }] },
    ],
  },
  {
    app: "an AI app.",
    label: "AI app",
    color: "text-[#C2255C] dark:text-[#F783AC]",
    columns: [
      { width: 400, parts: [{ name: "ai-image-generator", room: 443 }] },
      {
        width: 440,
        parts: [
          { name: "ai-thinking-mark", room: 346 },
          { name: "ai-composer", room: 191 },
        ],
      },
      { width: 384, parts: [{ name: "ai-music", room: 457 }] },
    ],
  },
  {
    app: "a dashboard.",
    label: "Dashboard",
    color: "text-[#0B7A53] dark:text-[#38D9A9]",
    columns: [
      { width: 760, parts: [{ name: "data-table", room: 540 }] },
      { width: 440, parts: [{ name: "bar-chart", room: 498 }] },
    ],
  },
  {
    app: "a travel app.",
    label: "Travel",
    color: "text-[#1C6FD1] dark:text-[#6CB2FF]",
    columns: [
      { width: 380, parts: [{ name: "weather-card", room: 440 }] },
      {
        width: 384,
        parts: [
          { name: "boarding-pass", room: 342 },
          { name: "phone-input", room: 132 },
        ],
      },
      { width: 380, parts: [{ name: "checkbox", room: 332 }] },
    ],
  },
  {
    app: "a team tool.",
    label: "Team tool",
    color: "text-[#6741D9] dark:text-[#B197FC]",
    columns: [
      { width: 800, parts: [{ name: "kanban-board", room: 536 }] },
      { width: 400, parts: [{ name: "notification-center", room: 561 }] },
    ],
  },
  {
    app: "a photo app.",
    label: "Photos",
    color: "text-[#C92A2A] dark:text-[#FF8787]",
    columns: [
      { width: 420, parts: [{ name: "photo-filters", room: 477 }] },
      {
        width: 400,
        parts: [
          { name: "image-placeholder", room: 282 },
          { name: "download-progress", room: 222 },
        ],
      },
      { width: 304, parts: [{ name: "lenticular-card", room: 485 }] },
    ],
  },
];

/** Room (px) the scenes are drawn in, scaled down to the screen's. */
const STAGE = 580;

/**
 * 6. Apps. The headline stays put while you scroll and only its last words
 * change, and the parts under it change with them: a shop, then an AI app,
 * then a dashboard. On phones the scenes follow each other.
 */
export function Apps() {
  return (
    <div className="pb-24">
      <Pinned />
      <Stacked />
      <div className={PAGE}>
        <More className="pt-24 md:pt-40" title="Whatever you're building." />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

function Pinned() {
  const track = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(1);
  const reduced = useReducedMotion();
  const scene = SCENES[index];

  useEffect(() => {
    const read = () => {
      const el = track.current;
      if (!el || el.offsetHeight === 0) {
        return;
      }
      const step = window.innerHeight * 0.8;
      const past = -el.getBoundingClientRect().top;
      const next = Math.round(past / step);
      setIndex(Math.min(SCENES.length - 1, Math.max(0, next)));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  // The next scene loads while this one is on screen.
  useEffect(() => {
    setLoaded((n) => Math.max(n, index + 1));
  }, [index]);

  const go = (i: number) => {
    const el = track.current;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top + i * window.innerHeight * 0.8,
        behavior: reduced ? "auto" : "smooth",
      });
    }
  };

  return (
    <section
      className="relative hidden lg:block"
      ref={track}
      style={{ height: `calc(100vh + ${(SCENES.length - 1) * 80}vh)` }}
    >
      <div className="sticky top-16 flex h-[calc(100vh-6.5rem)] flex-col overflow-hidden">
        <div className={cn(PAGE, "flex items-end justify-between gap-10 pt-6")}>
          <h1 className={cn(TITLE, "xl:text-[76px]", "leading-[1.02]")}>
            UI and AI components
            <br />
            for building <span className="sr-only">apps.</span>
            <span aria-hidden className="relative inline-block">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  className={cn("inline-block whitespace-nowrap", scene.color)}
                  exit={{
                    opacity: 0,
                    y: reduced ? 0 : "-0.4em",
                    filter: "blur(6px)",
                  }}
                  initial={{
                    opacity: 0,
                    y: reduced ? 0 : "0.4em",
                    filter: "blur(6px)",
                  }}
                  key={scene.app}
                  transition={{ type: "spring", duration: 0.5, bounce: 0.1 }}
                >
                  {scene.app}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>
          <div className="flex max-w-[380px] flex-col items-start gap-5 pb-2">
            <Pitch className="sm:text-[16px]" />
            <PushActions align="start" />
          </div>
        </div>

        <div className="relative mt-8 min-h-0 flex-1">
          {SCENES.map((item, i) =>
            i <= loaded ? (
              <SceneView
                away={i < index ? -1 : 1}
                key={item.app}
                scene={item}
                shown={i === index}
              />
            ) : null
          )}
        </div>

        <div className={cn(PAGE, "flex items-center justify-between py-4")}>
          <nav aria-label="Kinds of app" className="-ml-3.5 flex gap-1">
            {SCENES.map((item, i) => (
              <button
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 font-medium text-[14px]",
                  i === index
                    ? "bg-black text-white dark:bg-white dark:text-black"
                    : "text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white",
                  EASE_COLORS,
                  FOCUS
                )}
                key={item.app}
                onClick={() => go(i)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className={cn("flex gap-5", INK)}>
            {scene.columns
              .flatMap((column) => column.parts)
              .map((part) => (
                <Name key={part.name} name={part.name} />
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** One app's parts. The columns leave and arrive a beat apart. */
function SceneView({
  scene,
  shown,
  away,
}: {
  scene: Scene;
  shown: boolean;
  /** Which way it leaves: up once it's been seen, down before. */
  away: 1 | -1;
}) {
  const reduced = useReducedMotion();
  return (
    <div
      className={cn("absolute inset-0", !shown && "pointer-events-none")}
      inert={!shown}
    >
      <Fit className="px-8 pb-4">
        <div className="flex items-center gap-8" style={{ height: STAGE }}>
          {scene.columns.map((column, i) => (
            <motion.div
              animate={
                shown
                  ? { opacity: 1, y: 0, filter: "blur(0px)" }
                  : {
                      opacity: 0,
                      y: away * 48,
                      filter: "blur(6px)",
                    }
              }
              className="flex flex-col gap-8"
              initial={false}
              key={column.parts[0].name}
              style={{ width: column.width }}
              transition={{
                type: "spring",
                duration: shown ? 0.6 : 0.3,
                bounce: 0,
                delay: shown ? 0.08 + i * 0.05 : 0,
                // The start position is in the server's HTML, so reduced
                // motion only skips the travel.
                ...(reduced && { y: { duration: 0 } }),
              }}
            >
              {column.parts.map((part) => (
                <Live key={part.name} {...part} />
              ))}
            </motion.div>
          ))}
        </div>
      </Fit>
    </div>
  );
}

/** The same scenes one after another, for screens too small to pin. */
function Stacked() {
  return (
    <div className={cn(PAGE, "pt-14 lg:hidden")}>
      <h1 className={TITLE}>UI and AI components for building apps.</h1>
      <Pitch className="mt-6" />
      <div className="mt-8 flex">
        <PushActions align="start" />
      </div>
      {SCENES.map((scene) => (
        <section className="pt-24" key={scene.app}>
          <h2
            className={cn(
              "font-semibold text-[34px] leading-none tracking-[-0.045em]",
              INK
            )}
          >
            For <span className={scene.color}>{scene.app}</span>
          </h2>
          <div className="mt-8 flex flex-col gap-12">
            {scene.columns
              .flatMap((column) => column.parts)
              .map((part) => (
                <Exhibit key={part.name} {...part} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
