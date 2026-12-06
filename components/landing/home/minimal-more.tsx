"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import Link from "next/link";
import { type PointerEvent, Suspense, useState } from "react";
import { HoverLink } from "@/components/hover-link";
import CommandButton from "@/components/kokonutui/command-button";
import { LazyDemo } from "@/components/mdx/lazy-demo";
import { cn } from "@/lib/utils";
import { PlateFoot } from "./catalog";
import { Fit, LIVE, LiveFallback, useNearViewport } from "./live";
import type { Part } from "./parts";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  MONO,
  SOFT,
} from "./styles";

/**
 * Any component, live: the homepage's tuned entry when it has one, otherwise
 * the default export the docs demo renders.
 */
function AnyLive({ name }: { name: string }) {
  const entry = LIVE[name];
  if (entry) {
    const { Component } = entry;
    return (
      <Suspense fallback={<LiveFallback />}>
        <Component />
      </Suspense>
    );
  }
  return <LazyDemo demo={`kokonutui/${name}`} />;
}

/** Browse and Search as the same pill, one filled and one outlined. */
function Actions({ className }: { className?: string }) {
  const { setOpenSearch } = useSearchContext();
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <Link
        className={cn(
          "inline-flex h-10 items-center rounded-full bg-black px-5 font-medium text-[14px] text-white hover:bg-black/80 active:bg-black/70 dark:bg-white dark:text-black dark:active:bg-white/70 dark:hover:bg-white/85",
          EASE_COLORS,
          FOCUS
        )}
        href="/docs"
      >
        Browse components
      </Link>
      <span className="contents" data-search-intent>
        <CommandButton
          className="rounded-full border-black/[0.13] bg-white pl-4 text-black/70 hover:border-black/30 hover:bg-white hover:text-black dark:border-white/[0.14] dark:bg-black dark:text-white/70 dark:hover:border-white/35 dark:hover:bg-black dark:hover:text-white"
          onClick={() => setOpenSearch(true)}
        >
          Search
        </CommandButton>
      </span>
    </div>
  );
}

/* E, Every name ----------------------------------------------------------- */

/**
 * The whole library as one paragraph of names, AI first. Pointing at a name
 * runs that component, live, in the panel beside it; the other names step
 * back while you read. A click opens its docs. On touch, the first tap shows
 * it and the second opens it.
 */
export function EveryName({ parts }: { parts: Part[] }) {
  const [active, setActive] = useState(
    parts.find((p) => p.name === "ai-checkout")?.name ?? parts[0]?.name
  );
  const [reading, setReading] = useState(false);
  const part = parts.find((p) => p.name === active);

  const groups = new Map<string, Part[]>();
  for (const p of parts) {
    groups.set(p.category, [...(groups.get(p.category) ?? []), p]);
  }

  const point = (name: string) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      setActive(name);
      setReading(true);
    }
  };

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex flex-col gap-6 px-5 pt-10 pb-8 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10",
          CELL
        )}
      >
        <div className="flex flex-col gap-4">
          <h1
            className={cn(
              "home-enter font-semibold text-[clamp(36px,10vw,44px)] tracking-[-0.05em] sm:text-[56px]",
              INK,
              "leading-[0.95]"
            )}
            style={enter(0)}
          >
            UI and AI components <br />
            that feel right.
          </h1>
          <p
            className={cn(
              "home-enter max-w-[520px] text-pretty text-[17px] leading-[1.45]",
              SOFT
            )}
            style={enter(1)}
          >
            Here is every one of them. Point at a name to run it.
          </p>
        </div>
        <Actions className="home-enter" />
      </div>

      <div className={cn("grid grid-cols-1 lg:grid-cols-12", GRID)}>
        <p
          className={cn(
            "home-enter order-2 px-5 py-8 font-semibold text-[25px] tracking-[-0.035em] sm:px-8 sm:text-[32px] lg:order-1 lg:col-span-7 lg:px-10 lg:py-10",
            "leading-[1.2]",
            CELL
          )}
          onPointerLeave={() => setReading(false)}
          style={enter(2)}
        >
          {[...groups.entries()].map(([category, items]) => (
            <span key={category}>
              <span
                className={cn(
                  MONO,
                  "mr-2 align-[0.9em] font-medium text-[11px] tracking-normal",
                  LEAF
                )}
              >
                {category}
              </span>
              {items.map((p, i) => {
                const on = p.name === active;
                return (
                  <span key={p.name}>
                    <HoverLink
                      aria-current={on ? "true" : undefined}
                      className={cn(
                        "rounded-sm decoration-2 underline-offset-[0.18em]",
                        reading && !on
                          ? "text-black/25 dark:text-white/25"
                          : INK,
                        on && "underline",
                        "transition-colors duration-150 ease-out",
                        FOCUS
                      )}
                      href={p.url}
                      onClick={(e) => {
                        // Touch: the first tap shows it, the next opens it.
                        if (
                          !(on || window.matchMedia("(hover: hover)").matches)
                        ) {
                          e.preventDefault();
                          setActive(p.name);
                        }
                      }}
                      onFocus={() => setActive(p.name)}
                      onPointerEnter={point(p.name)}
                    >
                      {p.title}
                    </HoverLink>
                    <span
                      className={
                        reading ? "text-black/25 dark:text-white/25" : INK
                      }
                    >
                      {i === items.length - 1 ? ". " : ", "}
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </p>

        <div
          className={cn(
            "sticky top-[114px] z-10 order-1 lg:static lg:order-2 lg:col-span-5",
            CELL
          )}
        >
          {part ? (
            <figure
              className={cn(
                "home-enter flex h-[300px] flex-col border-b sm:h-[420px] lg:sticky lg:top-[108px] lg:h-[calc(100svh-128px)] lg:max-h-[720px] lg:border-b-0",
                CELL,
                LINE
              )}
              style={enter(2)}
            >
              <div className="flex items-baseline justify-between gap-4 px-4 pt-3.5">
                <span className={cn(MONO, "font-medium text-[12px]", LEAF)}>
                  {part.code}
                </span>
                <span className={cn(META, "truncate")}>
                  {LIVE[part.name]?.hint ?? part.category}
                </span>
              </div>
              <div className="relative flex-1">
                <Fit className="px-5 py-4" key={part.name}>
                  <AnyLive name={part.name} />
                </Fit>
              </div>
              <PlateFoot part={part} />
            </figure>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** A scene's component, mounted once the scene comes near the screen. */
function Stage({ name }: { name: string }) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div className="relative h-[520px] sm:h-[600px]" ref={ref}>
      <Fit className="px-5 py-8">{near ? <AnyLive name={name} /> : null}</Fit>
    </div>
  );
}

/* F, Spotlight ------------------------------------------------------------ */

/** One component per screen, AI and UI in turns. */
const SCENES = [
  { name: "ai-checkout", line: "Pay without leaving the chat." },
  { name: "receipt-printer", line: "Then pull the receipt to tear it off." },
  { name: "ai-schedule", line: "Two calendars, one free slot." },
  { name: "stay-picker", line: "Check-in, check-out, done." },
  { name: "ai-tool-calls", line: "Calls stream in, then fold away." },
  { name: "spending-ring", line: "Flick it and let it settle." },
  { name: "ai-voice", line: "Talk, review, send." },
  { name: "slide-to-confirm", line: "Slide all the way to pay." },
];

/**
 * A quiet first screen, then one component per screen at its own size, its
 * name set large under it. Nothing else competes with it.
 */
export function Spotlight({ parts }: { parts: Part[] }) {
  const scenes = SCENES.flatMap((scene) => {
    const part = parts.find((p) => p.name === scene.name);
    return part ? [{ ...scene, part }] : [];
  });

  return (
    <section
      aria-label="Kokonut UI"
      className={cn("grid grid-cols-1 border", GRID, LINE)}
    >
      <div
        className={cn(
          "flex min-h-[calc(100svh-220px)] flex-col items-center justify-center gap-7 px-5 py-20 text-center sm:px-8",
          CELL
        )}
      >
        <h1
          className={cn(
            "home-enter font-semibold text-[clamp(44px,12vw,56px)] tracking-[-0.06em] sm:text-[clamp(64px,8.4vw,120px)]",
            INK,
            "leading-[0.9]"
          )}
          style={enter(0)}
        >
          UI and AI components <br />
          that feel right.
        </h1>
        <p
          className={cn(
            "home-enter max-w-[520px] text-pretty text-[18px] leading-[1.45] sm:text-[20px]",
            SOFT
          )}
          style={enter(1)}
        >
          Open-source React components for the chat and the app around it.
          Scroll to meet a few.
        </p>
        <Actions className="home-enter justify-center" />
      </div>

      {scenes.map(({ part, line }, i) => (
        <figure className={cn("flex flex-col", CELL)} key={part.name}>
          <div className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-8">
            <span className={cn(MONO, "text-[12px]", SOFT)}>
              {String(i + 1).padStart(2, "0")} /{" "}
              {String(scenes.length).padStart(2, "0")}
            </span>
            <span className={cn(MONO, "font-medium text-[12px]", LEAF)}>
              {part.categorySlug === "ai" ? "AI" : "UI"} · {part.code}
            </span>
          </div>
          <Stage name={part.name} />
          <figcaption className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
            <span className="flex flex-col gap-2">
              <HoverLink
                className={cn(
                  "w-fit font-semibold text-[40px] leading-[0.95] tracking-[-0.05em] underline-offset-[0.12em] hover:underline sm:text-[64px]",
                  INK,
                  FOCUS
                )}
                href={part.url}
              >
                {part.title}
              </HoverLink>
              <span className={cn("text-[16px] sm:text-[18px]", SOFT)}>
                {line}
              </span>
            </span>
            <span className={cn(META, "sm:text-right")}>
              {part.dependencies.length
                ? part.dependencies.join(", ")
                : "no extra packages"}
            </span>
          </figcaption>
        </figure>
      ))}

      <Link
        className={cn(
          "flex items-center justify-center px-5 py-6 font-medium text-[15px]",
          CELL,
          INK,
          "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
          EASE_COLORS,
          FOCUS
        )}
        href="/docs"
      >
        See every component
      </Link>
    </section>
  );
}
