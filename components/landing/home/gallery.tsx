"use client";

import {
  MotionConfig,
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import { cn } from "@/lib/utils";
import { InlineLink, PushActions } from "./actions";
import {
  type CategoryLink,
  type GalleryPart,
  WALL,
  type WallColumn,
} from "./gallery-parts";
import { LIVE, useNearViewport } from "./live";
import { PluginNews } from "./plugin-news";
import { ProSection } from "./pro-section";
import { EASE_COLORS, enter, FOCUS, INK, SOFT } from "./styles";

// The first screen's parts start loading with the page instead of after it
// has hydrated, so they're ready about when the headline lands.
if (typeof window !== "undefined") {
  for (const { parts } of WALL) {
    LIVE[parts[0].name]?.preload();
  }
}

/**
 * The homepage: a wall of live parts that comes up on both sides of the
 * headline and closes under it, edge to edge, then every category and Pro.
 */
export function Gallery({
  parts,
  categories,
}: {
  parts: GalleryPart[];
  categories: CategoryLink[];
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip pb-24">
        <Arch parts={parts} />
        <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
          <Closing categories={categories} />
          <ProSection />
        </div>
      </div>
    </MotionConfig>
  );
}

/**
 * The headline and the wall. On desktop the headline stands in the arch's
 * opening, and scrolling moves the outer columns faster than the middle;
 * nothing moves by itself. Narrower, the wall follows the headline in two
 * columns, or one.
 */
function Arch({ parts }: { parts: GalleryPart[] }) {
  const wall = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wall,
    offset: ["start start", "end end"],
  });
  const wide = useWide();
  const byName = new Map(parts.map((part) => [part.name, part]));

  return (
    <div className="relative" ref={wall}>
      <Hero />
      <div className="mt-16 grid grid-cols-1 gap-x-7 gap-y-14 px-5 sm:grid-cols-2 sm:px-8 lg:mt-0 lg:flex lg:justify-center lg:px-0 lg:pt-6">
        {WALL.map((column, i) => (
          <Column
            byName={byName}
            column={column}
            key={column.parts[0].name}
            order={Math.abs(i - 2)}
            progress={scrollYProgress}
            still={!wide}
          />
        ))}
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section
      aria-label="Kokonut UI"
      className="mx-auto flex max-w-[760px] flex-col items-center px-5 pt-16 text-center lg:absolute lg:inset-x-0 lg:top-0 lg:max-w-[700px] lg:px-0 lg:pt-[92px]"
    >
      <h1
        className={cn(
          "home-enter text-balance font-semibold text-[clamp(40px,8vw,68px)] leading-[0.96] tracking-[-0.055em]",
          INK
        )}
        style={enter(0)}
      >
        UI and AI components for building apps.
      </h1>
      <p
        className="home-enter mt-6 max-w-[560px] text-pretty text-[17px] leading-[1.5] tracking-[-0.01em] sm:text-[19px]"
        style={enter(1)}
      >
        <span className={INK}>
          Open-source React components, from buttons to AI chat.
        </span>{" "}
        <span className={SOFT}>
          Add one with the <InlineLink href="/docs">CLI</InlineLink>,{" "}
          <InlineLink href="/docs/agents#kokonut-ui-mcp-server">MCP</InlineLink>{" "}
          or{" "}
          <InlineLink href="/docs/agents#ask-your-agent">
            ask your agent
          </InlineLink>
          .
        </span>
      </p>
      <PluginNews />
      <div className="home-enter mt-7" style={enter(2)}>
        <PushActions />
      </div>
      {/* In the opening of the arch, so it's seen without scrolling. */}
      <KeptFreeBy
        className="home-enter mt-9"
        placement="kept-free-by"
        style={enter(3)}
      />
    </section>
  );
}

function Column({
  column: { top, drift, first, parts },
  byName,
  order,
  progress,
  still,
}: {
  column: WallColumn;
  byName: Map<string, GalleryPart>;
  /** Its step in the hero's entrance, from the middle column out. */
  order: number;
  progress: MotionValue<number>;
  still: boolean;
}) {
  const reduced = useReducedMotion();
  const y = useTransform(progress, [0, 1], [0, -drift]);
  return (
    <motion.div
      className={cn(
        "max-lg:!mt-0 flex min-w-0 flex-col gap-12 lg:w-[clamp(316px,21vw,380px)] lg:shrink-0",
        "sm:max-lg:last:col-span-2 sm:max-lg:last:grid sm:max-lg:last:grid-cols-2 sm:max-lg:last:gap-x-7",
        first && "max-lg:order-first"
      )}
      style={{ marginTop: top, y: still || reduced ? 0 : y }}
    >
      {parts.map(({ name, room, desktop }) => {
        const part = byName.get(name);
        return part ? (
          <Exhibit
            className={desktop ? "max-lg:hidden" : undefined}
            key={name}
            order={order}
            part={part}
            room={room}
          />
        ) : null;
      })}
    </motion.div>
  );
}

/**
 * A live part and its name. It mounts after hydration (a lazy part rendered
 * on the server didn't match the client), once it's within a screen of the
 * viewport. It holds its room until then, so nothing below moves, and the
 * figure only enters once the part is there: the part and its name arrive
 * together instead of a name under a gap.
 */
function Exhibit({
  part,
  room,
  order,
  className,
}: {
  part: GalleryPart;
  room: number;
  order: number;
  className?: string;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const { Component: Demo } = LIVE[part.name];
  const [landed, setLanded] = useState(false);
  return (
    <figure
      className={cn(landed ? "home-enter" : "opacity-0", INK, className)}
      style={enter(order)}
    >
      <div
        className="flex w-full items-center justify-center"
        ref={ref}
        style={{ minHeight: room }}
      >
        {near ? (
          <Suspense fallback={null}>
            <Demo />
            <OnLanded onLanded={() => setLanded(true)} />
          </Suspense>
        ) : null}
      </div>
      <figcaption className="mt-4 text-[14px]">
        <Link
          className={cn(
            "font-medium text-black/70 tracking-[-0.01em] hover:text-black dark:text-white/70 dark:hover:text-white",
            EASE_COLORS,
            FOCUS
          )}
          href={part.url}
        >
          {part.title}
        </Link>
      </figcaption>
    </figure>
  );
}

/** Renders nothing; tells its parent once its Suspense boundary has resolved. */
function OnLanded({ onLanded }: { onLanded: () => void }) {
  const done = useRef(onLanded);
  useLayoutEffect(() => {
    done.current();
  }, []);
  return null;
}

function Closing({ categories }: { categories: CategoryLink[] }) {
  return (
    <section
      aria-labelledby="closing-title"
      // The outer columns drift up past the wall's end, which already leaves
      // room on desktop. Without the drift it takes its own.
      className="flex flex-col items-center pt-28 text-center lg:pt-14 motion-reduce:lg:pt-28"
    >
      <h2
        className={cn(
          "text-balance font-semibold text-[clamp(32px,5vw,52px)] leading-[1] tracking-[-0.05em]",
          INK
        )}
        id="closing-title"
      >
        There&apos;s more in every category.
      </h2>
      <nav
        aria-label="Categories"
        className="mt-8 flex max-w-[880px] flex-wrap justify-center gap-2"
      >
        {categories.map((category) => (
          <Link
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[14px] text-black/70 ring-1 ring-black/[0.1] hover:text-black hover:ring-black/30 dark:text-white/70 dark:ring-white/[0.14] dark:hover:text-white dark:hover:ring-white/35",
              "transition-[color,box-shadow] duration-150 ease-out",
              FOCUS
            )}
            href={category.url}
            key={category.url}
          >
            {category.title}
          </Link>
        ))}
      </nav>
      <div className="mt-10">
        <PushActions />
      </div>
    </section>
  );
}

/** Whether the columns stand side by side. False until the page has hydrated. */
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
