"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  Suspense,
  useEffect,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  type Arrival,
  Gallery,
  type HeroRowProps,
  OnLanded,
  type PickPart,
} from "./gallery";
import { LIVE, useNearViewport } from "./live";
import type { Part } from "./parts";
import { PROTOTYPES, type PrototypeId } from "./prototype-ids";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  GRID,
  INK,
  LINE,
  META,
} from "./styles";

const ROWS = {
  deck: (props: HeroRowProps) => <Deck {...props} />,
  grid: (props: HeroRowProps) => <Grid {...props} />,
  stage: (props: HeroRowProps) => <Stage {...props} />,
};

export function Prototype({ id, parts }: { id: PrototypeId; parts: Part[] }) {
  const arrival: Arrival | undefined =
    id === "settle" || id === "focus" || id === "wipe" ? id : undefined;
  const row =
    id === "deck" || id === "grid" || id === "stage" ? ROWS[id] : undefined;
  return (
    <>
      <ReviewBar current={id} />
      <Gallery arrival={arrival} heroRow={row} parts={parts} />
    </>
  );
}

/**
 * A small switcher above the hero. Plain links, so every switch is a full
 * page load and the arrival plays again.
 */
function ReviewBar({ current }: { current: PrototypeId }) {
  const item = (href: string, label: string, on: boolean) => (
    <a
      className={cn(
        "rounded-full px-2.5 py-1",
        on
          ? "bg-black text-white dark:bg-white dark:text-black"
          : "text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      href={href}
      key={href}
    >
      {label}
    </a>
  );
  return (
    <nav
      aria-label="Prototypes"
      className={cn(
        META,
        "absolute top-3 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full border bg-white/90 p-1 backdrop-blur dark:bg-black/80",
        LINE
      )}
    >
      {item("/", "Current", false)}
      <span className="px-1.5 text-black/30 dark:text-white/30">Arrival</span>
      {PROTOTYPES.filter((p) => p.kind === "Arrival").map((p) =>
        item(`/prototypes/${p.id}`, p.label, p.id === current)
      )}
      <span className="px-1.5 text-black/30 dark:text-white/30">Showcase</span>
      {PROTOTYPES.filter((p) => p.kind === "Showcase").map((p) =>
        item(`/prototypes/${p.id}`, p.label, p.id === current)
      )}
    </nav>
  );
}

/* Shared ---------------------------------------------------------------- */

const SHOWN = [
  "ai-composer",
  "now-playing",
  "ai-voice",
  "ai-tool-calls",
  "ai-token-alternatives",
  "smooth-tab",
];

function pickAll(pick: PickPart, names: string[]) {
  return names.flatMap((name) => {
    const part = pick(name);
    return part ? [part] : [];
  });
}

function categoryOf(part: Part) {
  return part.categorySlug === "ai" ? "AI" : part.category;
}

/** One live part, mounted after hydration; tells its parent when it's in. */
function Live({ part, onLanded }: { part: Part; onLanded?: () => void }) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const { Component: Demo } = LIVE[part.name];
  return (
    <div className="flex w-full items-center justify-center" ref={ref}>
      {near ? (
        <Suspense fallback={null}>
          <Demo />
          {onLanded ? <OnLanded onLanded={onLanded} /> : null}
        </Suspense>
      ) : null}
    </div>
  );
}

/** Ms to wait so a part that lands early still arrives after the words. */
function waitFor(notBefore: number) {
  return Math.max(0, Math.round(notBefore - performance.now()));
}

/* Deck ------------------------------------------------------------------ */

/**
 * The parts as a stack of cards. The front one is live; the next two peek
 * out above it. Arrows, the chevrons or a peeking card bring the next one
 * forward, and the old front slides back to the bottom of the pile. On
 * arrival the pile lands squared up, then fans out.
 */
function Deck({ pick, point, notBefore }: HeroRowProps) {
  const cards = pickAll(pick, SHOWN.slice(0, 5));
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [wait, setWait] = useState<number | null>(null);
  const [fanned, setFanned] = useState(false);
  const front = cards[order[0] ?? 0];

  useEffect(() => {
    if (wait === null) {
      return;
    }
    const id = window.setTimeout(() => setFanned(true), wait + 220);
    return () => window.clearTimeout(id);
  }, [wait]);

  useEffect(() => {
    for (const name of SHOWN) {
      LIVE[name]?.preload();
    }
  }, []);

  if (!front) {
    return null;
  }

  const bring = (index: number) => {
    setOrder((now) => [index, ...now.filter((i) => i !== index)]);
    point(cards[index]?.name ?? "");
  };
  const step = (by: 1 | -1) => {
    const next =
      by === 1
        ? [...order.slice(1), ...order.slice(0, 1)]
        : [...order.slice(-1), ...order.slice(0, -1)];
    setOrder(next);
    point(cards[next[0] ?? 0]?.name ?? "");
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      step(1);
    } else if (e.key === "ArrowLeft") {
      step(-1);
    }
  };

  return (
    <section
      aria-label="Live components"
      aria-roledescription="carousel"
      className={cn(
        "w-full max-w-[620px] text-left",
        wait === null ? "opacity-0" : "home-enter"
      )}
      style={enter(0, wait ?? 0)}
    >
      <div className="relative h-[340px] pt-8">
        {cards.map((card, i) => {
          const slot = order.indexOf(i);
          const peek = fanned ? Math.min(slot, 3) : 0;
          return (
            <div
              aria-hidden={slot !== 0}
              className={cn(
                "absolute inset-x-0 top-8 flex h-[300px] items-center justify-center rounded-[20px] border p-6",
                "bg-white shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)] dark:bg-neutral-900 dark:shadow-none",
                LINE,
                "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-opacity"
              )}
              key={card.name}
              style={
                {
                  zIndex: cards.length - slot,
                  opacity: slot > 2 ? 0 : 1,
                  transform: `translateY(${-peek * 14}px) scale(${1 - peek * 0.045})`,
                  transformOrigin: "50% 0%",
                } as CSSProperties
              }
            >
              <div className="w-full" inert={slot !== 0}>
                <Live
                  onLanded={
                    i === 0 ? () => setWait(waitFor(notBefore)) : undefined
                  }
                  part={card}
                />
              </div>
              {slot === 0 ? null : (
                // A peeking card is one big button that brings it forward.
                <button
                  aria-label={`Show ${card.title}`}
                  className="absolute inset-0 cursor-pointer rounded-[20px] outline-none"
                  onClick={() => bring(i)}
                  tabIndex={-1}
                  type="button"
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 text-[14px]">
        <span className="flex items-baseline gap-3">
          <Link
            className={cn("font-medium tracking-[-0.01em]", INK, FOCUS)}
            href={front.url}
          >
            {front.title}
          </Link>
          <span className="text-[13px] text-black/45 dark:text-white/45">
            {categoryOf(front)}
          </span>
        </span>
        <span className="flex items-center gap-1">
          <span className={cn(META, "mr-2 tabular-nums")}>
            {(order[0] ?? 0) + 1} / {cards.length}
          </span>
          <DeckButton
            label="Previous"
            onClick={() => step(-1)}
            onKeyDown={onKeyDown}
          >
            <ChevronLeftIcon className="size-4" />
          </DeckButton>
          <DeckButton
            label="Next"
            onClick={() => step(1)}
            onKeyDown={onKeyDown}
          >
            <ChevronRightIcon className="size-4" />
          </DeckButton>
        </span>
      </div>
    </section>
  );
}

function DeckButton({
  label,
  onClick,
  onKeyDown,
  children,
}: {
  label: string;
  onClick: () => void;
  /** Left and right arrows step through the deck from either button. */
  onKeyDown: (e: KeyboardEvent) => void;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className={cn(
        "flex size-8 items-center justify-center rounded-full text-black/60 hover:bg-black/[0.05] hover:text-black dark:text-white/60 dark:hover:bg-white/[0.08] dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      onClick={onClick}
      onKeyDown={onKeyDown}
      type="button"
    >
      {children}
    </button>
  );
}

/* Grid ------------------------------------------------------------------ */

const GRID_CELLS = [
  { name: "ai-composer", span: true, height: 300 },
  { name: "now-playing", span: false, height: 300 },
  { name: "ai-voice", span: false, height: 270 },
  { name: "ai-tool-calls", span: false, height: 270 },
  { name: "ai-token-alternatives", span: false, height: 270 },
];

/**
 * The catalog's hairline grid, in the hero: the composer across two cells,
 * four parts around it, each named in the corner of its cell. The frame
 * opens from the middle as the words land; each cell's part comes in as it
 * loads, one beat after the one before.
 */
function Grid({ pick, point, notBefore }: HeroRowProps) {
  const cells = GRID_CELLS.flatMap((cell) => {
    const part = pick(cell.name);
    return part ? [{ ...cell, part }] : [];
  });
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    setOpen(waitFor(notBefore - 300));
  }, [notBefore]);

  return (
    <section
      aria-label="Live components"
      className={cn(
        "grid w-full max-w-[1120px] grid-cols-1 border text-left lg:grid-cols-3",
        GRID,
        LINE,
        open === null ? "opacity-0" : "home-open"
      )}
      style={{ "--open-delay": `${open ?? 0}ms` } as CSSProperties}
    >
      {cells.map((cell, i) => (
        <GridCell
          className={cn(
            cell.span && "lg:col-span-2",
            // Phones get the first two; the rest is in the gallery below.
            i > 1 && "hidden lg:flex"
          )}
          height={cell.height}
          index={i}
          key={cell.name}
          notBefore={notBefore}
          onPoint={() => point(cell.name)}
          part={cell.part}
        />
      ))}
    </section>
  );
}

function GridCell({
  part,
  height,
  index,
  notBefore,
  onPoint,
  className,
}: {
  part: Part;
  height: number;
  index: number;
  notBefore: number;
  onPoint: () => void;
  className?: string;
}) {
  const [wait, setWait] = useState<number | null>(null);
  return (
    <figure
      className={cn("relative flex flex-col", CELL, className)}
      {...{ onFocus: onPoint, onPointerEnter: onPoint }}
    >
      <div
        className={cn(
          "flex flex-1 items-center justify-center px-6 pt-10 pb-4",
          wait === null ? "opacity-0" : "home-enter"
        )}
        style={{ ...enter(index, wait ?? 0), minHeight: height }}
      >
        <Live onLanded={() => setWait(waitFor(notBefore))} part={part} />
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 px-5 pb-4 text-[13.5px]">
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
        <span className={META}>{categoryOf(part)}</span>
      </figcaption>
    </figure>
  );
}

/* Stage ----------------------------------------------------------------- */

/**
 * One stage, one part at a time, with the parts' names in a row under it.
 * Point at a name and the stage swaps to it through a short blur; the dot
 * glides to the name. Nothing changes on its own.
 */
function Stage({ pick, point, notBefore }: HeroRowProps) {
  const parts = pickAll(pick, SHOWN);
  const [shown, setShown] = useState(parts[0]?.name ?? "");
  const [wait, setWait] = useState<number | null>(null);
  const part = parts.find((p) => p.name === shown) ?? parts[0];

  useEffect(() => {
    for (const name of SHOWN) {
      LIVE[name]?.preload();
    }
  }, []);

  if (!part) {
    return null;
  }

  const show = (name: string) => {
    setShown(name);
    point(name);
  };

  return (
    <section
      aria-label="Live components"
      className={cn(
        "flex w-full max-w-[640px] flex-col items-center",
        wait === null ? "opacity-0" : "home-enter"
      )}
      style={enter(0, wait ?? 0)}
    >
      <div className="relative flex h-[300px] w-full items-center justify-center text-left">
        <div
          className={cn("w-full", wait !== null && "home-swap")}
          key={part.name}
        >
          <Live
            onLanded={
              wait === null ? () => setWait(waitFor(notBefore)) : undefined
            }
            part={part}
          />
        </div>
      </div>
      <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-1 gap-y-2 text-[14px]">
        {parts.map((p) => {
          const on = p.name === part.name;
          return (
            <li key={p.name}>
              <button
                aria-pressed={on}
                className={cn(
                  "relative rounded-full px-3 py-1.5 font-medium tracking-[-0.01em]",
                  on
                    ? INK
                    : "text-black/50 hover:text-black dark:text-white/50 dark:hover:text-white",
                  EASE_COLORS,
                  FOCUS
                )}
                onClick={() => show(p.name)}
                onFocus={() => show(p.name)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    show(p.name);
                  }
                }}
                type="button"
              >
                {on ? (
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-black/[0.05] dark:bg-white/[0.08]"
                    layoutId="stage-pill"
                    transition={{ type: "spring", duration: 0.38, bounce: 0 }}
                  />
                ) : null}
                <span className="relative">{p.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
