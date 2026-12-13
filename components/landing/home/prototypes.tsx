"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { type Arrival, Exhibit, Gallery, type HeroRowProps } from "./gallery";
import type { Part } from "./parts";
import { PROTOTYPES, type PrototypeId } from "./prototype-ids";
import { EASE_COLORS, FOCUS, INK, LINE, META } from "./styles";

const ROWS = {
  thread: (props: HeroRowProps) => <Thread {...props} />,
  shelf: (props: HeroRowProps) => <Shelf {...props} />,
  pair: (props: HeroRowProps) => <Pair {...props} />,
};

export function Prototype({ id, parts }: { id: PrototypeId; parts: Part[] }) {
  const arrival: Arrival | undefined =
    id === "fullstop" || id === "keys" || id === "dock" ? id : undefined;
  const row =
    id === "thread" || id === "shelf" || id === "pair" ? ROWS[id] : undefined;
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

/* Thread --------------------------------------------------------------- */

const THREAD = [
  { name: "ai-tool-calls", room: 220 },
  { name: "ai-token-alternatives", room: 270 },
  { name: "ai-composer", room: 191 },
];

/**
 * The hero as the chat itself: the agent at work, its reply, and the
 * composer at the bottom for your turn, each one a live part, one column,
 * read top to bottom.
 */
function Thread({ pick, point }: HeroRowProps) {
  return (
    <div className="flex w-full max-w-[576px] flex-col gap-10">
      {THREAD.map((item, i) => {
        const part = pick(item.name);
        return part ? (
          <Exhibit
            hints={item.name === "ai-composer"}
            key={item.name}
            onPoint={() => point(item.name)}
            order={i}
            part={part}
            room={item.room}
          />
        ) : null;
      })}
    </div>
  );
}

/* Shelf ---------------------------------------------------------------- */

const SHELF = [
  { name: "ai-loading", room: 180, width: 360 },
  { name: "smooth-tab", room: 280, width: 340 },
  { name: "now-playing", room: 264, width: 280 },
  { name: "ai-composer", room: 191, width: 576 },
  { name: "ai-voice", room: 200, width: 280 },
  { name: "ai-tool-calls", room: 220, width: 360 },
  { name: "ai-token-alternatives", room: 270, width: 360 },
];
const MIDDLE = SHELF.findIndex((item) => item.name === "ai-composer");

/**
 * One row of live parts across the whole width, the composer in the middle
 * and more either side, running off the edges of the screen: scroll or
 * swipe it sideways. They land from the middle out.
 */
function Shelf({ pick, point }: HeroRowProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const middle = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = scroller.current;
    const item = middle.current;
    if (row && item) {
      const a = row.getBoundingClientRect();
      const b = item.getBoundingClientRect();
      row.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
    }
  }, []);
  return (
    <div className="w-screen shrink-0">
      {/* Room above the row for the composer's @ menu, which a scrolling
          box would otherwise clip; the room itself lets clicks through. */}
      <div
        className="pointer-events-none -mt-[260px] flex snap-x snap-mandatory items-end gap-16 overflow-x-auto px-[12vw] pt-[260px] pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={scroller}
      >
        {SHELF.map((item, i) => {
          const part = pick(item.name);
          return part ? (
            <div
              className="pointer-events-auto shrink-0 snap-center"
              key={item.name}
              ref={i === MIDDLE ? middle : undefined}
              style={{ width: item.width }}
            >
              <Exhibit
                hints={i === MIDDLE}
                onPoint={() => point(item.name)}
                order={Math.abs(i - MIDDLE)}
                part={part}
                room={item.room}
              />
            </div>
          ) : null;
        })}
      </div>
    </div>
  );
}

/* Pair ----------------------------------------------------------------- */

/**
 * The headline, shown: one UI part and one AI part, side by side and
 * labelled, in the order the headline names them.
 */
function Pair({ pick, point }: HeroRowProps) {
  const ui = pick("boarding-pass");
  const ai = pick("ai-composer");
  if (!(ui && ai)) {
    return null;
  }
  return (
    <div className="grid w-full max-w-[1080px] grid-cols-1 items-end gap-16 lg:grid-cols-2 lg:gap-20">
      <PairSide label="UI">
        <Exhibit
          className="mx-auto w-full max-w-[340px]"
          onPoint={() => point(ui.name)}
          order={0}
          part={ui}
          room={350}
        />
      </PairSide>
      <PairSide label="AI">
        <Exhibit
          hints
          onPoint={() => point(ai.name)}
          order={1}
          part={ai}
          room={191}
        />
      </PairSide>
    </div>
  );
}

/** One side of the pair, its letters under it on one line with the other's. */
function PairSide({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      {children}
      <span
        className={cn(
          "mt-8 border-t pt-4 text-center font-semibold text-[28px] tracking-[-0.04em]",
          LINE,
          INK
        )}
      >
        {label}
      </span>
    </div>
  );
}
