"use client";

import { Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { type ComponentType, useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import DataTableA from "./data-table/a";
import DataTableB from "./data-table/b";
import DataTableC from "./data-table/c";
import EventCalendarA from "./event-calendar/a";
import EventCalendarB from "./event-calendar/b";
import EventCalendarC from "./event-calendar/c";
import KanbanBoardA from "./kanban-board/a";
import KanbanBoardB from "./kanban-board/b";
import KanbanBoardC from "./kanban-board/c";
import TimelineA from "./timeline/a";
import TimelineB from "./timeline/b";
import TimelineC from "./timeline/c";
import TreeViewA from "./tree-view/a";
import TreeViewB from "./tree-view/b";
import TreeViewC from "./tree-view/c";

interface Variant {
  name: string;
  /** What it is for and what to try. */
  note: string;
  cost: string;
  Demo: ComponentType;
}

const SETS: { slug: string; title: string; variants: Variant[] }[] = [
  {
    slug: "data-table",
    title: "Data Table",
    variants: [
      {
        name: "Regroup",
        note: "Expenses. Group by category, person or month: rows travel to their group, subtotals and the bar on top follow. Click Amount to sort.",
        cost: "Best for up to a few hundred rows.",
        Demo: DataTableA,
      },
      {
        name: "Charts in the header",
        note: "Orders. Every header is a small chart of its column. Drag across Total or Date, or click a status: the table and the other charts filter together.",
        cost: "The header is taller than a plain table's.",
        Demo: DataTableB,
      },
      {
        name: "Spreadsheet",
        note: "Stock list. Select a range for its sum, type to edit, drag the corner to fill, paste from Excel, undo.",
        cost: "Mostly a desktop tool; phones get tap to edit.",
        Demo: DataTableC,
      },
    ],
  },
  {
    slug: "kanban-board",
    title: "Kanban Board",
    variants: [
      {
        name: "Pipeline",
        note: "Sales deals. The ribbon on top is the money in each stage. Drag a deal and watch it swell, with the forecast.",
        cost: "Needs cards that carry an amount.",
        Demo: KanbanBoardA,
      },
      {
        name: "Folding columns",
        note: "Content plan. Columns fold into a strip of thumbnails, so five stages fit any width. Click one, or hold a card over it, to open it.",
        cost: "You read two columns at a time, not five.",
        Demo: KanbanBoardB,
      },
      {
        name: "Order tickets",
        note: "Kitchen orders. Paper tickets hang from a rail and swing when you move them; the strip fills as the order gets late.",
        cost: "The most themed of the three.",
        Demo: KanbanBoardC,
      },
    ],
  },
  {
    slug: "event-calendar",
    title: "Event Calendar",
    variants: [
      {
        name: "Focus week",
        note: "A month where the week you click opens in place and the others shrink to thin lines. The calendar never changes height.",
        cost: "Shows details for one week at a time.",
        Demo: EventCalendarA,
      },
      {
        name: "Bookings by room",
        note: "One day, one row per room. Drag a booking to move it, pull its edge for more time. Clashes are refused.",
        cost: "A day view, not a month.",
        Demo: EventCalendarB,
      },
      {
        name: "Month and agenda",
        note: "A small month shaded by how busy each day is, tied to an agenda. Scroll the agenda and the day follows; click a day and the agenda goes there.",
        cost: "Read only: no dragging.",
        Demo: EventCalendarC,
      },
    ],
  },
  {
    slug: "tree-view",
    title: "Tree View",
    variants: [
      {
        name: "Checkbox tree",
        note: "Choose what to sync. A tick runs down the branch, parents go half ticked, and the storage bar follows.",
        cost: "For choosing, not for reordering.",
        Demo: TreeViewA,
      },
      {
        name: "Nested pages",
        note: "A docs sidebar. Drag up or down to move, left or right to change depth. Add and rename in place.",
        cost: "Closest to what Notion users know.",
        Demo: TreeViewB,
      },
      {
        name: "Branching chart",
        note: "An org chart that grows sideways. Click a person: the branch draws itself and the chart makes room.",
        cost: "Wide, so phones scroll it sideways.",
        Demo: TreeViewC,
      },
    ],
  },
  {
    slug: "timeline",
    title: "Timeline",
    variants: [
      {
        name: "Ruler",
        note: "A company story. Drag the ruler through the years; the year rolls, the photo changes, and it settles on a milestone.",
        cost: "One milestone on screen at a time.",
        Demo: TimelineA,
      },
      {
        name: "Roadmap",
        note: "A Gantt chart. Drag or stretch a bar: whatever depends on it gets pushed along.",
        cost: "A planning tool more than a story.",
        Demo: TimelineB,
      },
      {
        name: "Itinerary",
        note: "A day trip. The clock rides the line: drag it and the stop you are at opens, with the train or walk to the next one drawn.",
        cost: "Fits one day best.",
        Demo: TimelineC,
      },
    ],
  },
];

const LETTERS = ["A", "B", "C"];
const TYPING = /^(INPUT|TEXTAREA|SELECT)$/;

function readHash() {
  const [slug, letter] = window.location.hash.slice(1).split("/");
  const set = Math.max(
    0,
    SETS.findIndex((s) => s.slug === slug)
  );
  return { set, variant: Math.max(0, LETTERS.indexOf(letter?.toUpperCase())) };
}

const TAB =
  "h-8 shrink-0 cursor-pointer rounded-full px-3 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/40";
const TAB_ON = "bg-black text-white dark:bg-white dark:text-black";
const TAB_OFF =
  "text-black/60 hover:bg-black/5 hover:text-black dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white";

export function Compare() {
  const [at, setAt] = useState<{ set: number; variant: number } | null>(null);
  const [phone, setPhone] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const sync = () => setAt(readHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = useCallback((set: number, variant: number) => {
    window.history.replaceState(
      null,
      "",
      `#${SETS[set].slug}/${LETTERS[variant].toLowerCase()}`
    );
    setAt({ set, variant });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        !at ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.defaultPrevented ||
        TYPING.test(target.tagName) ||
        target.closest("[role=grid],[contenteditable=true]")
      ) {
        return;
      }
      const letter = LETTERS.indexOf(e.key.toUpperCase());
      if (letter >= 0) {
        go(at.set, letter);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, go]);

  if (!at) {
    return null;
  }
  const set = SETS[at.set];
  const { Demo, name, note, cost } = set.variants[at.variant];

  return (
    <main className="min-h-dvh bg-white text-black dark:bg-black dark:text-white">
      <header className="sticky top-0 z-40 border-black/10 border-b bg-white dark:border-white/15 dark:bg-black">
        <div className="flex items-center gap-2 px-3 py-2 md:px-6">
          <nav
            aria-label="Component"
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
          >
            {SETS.map((s, i) => (
              <button
                aria-current={i === at.set ? "page" : undefined}
                className={cn(TAB, i === at.set ? TAB_ON : TAB_OFF)}
                key={s.slug}
                onClick={() => go(i, 0)}
                type="button"
              >
                {s.title}
              </button>
            ))}
          </nav>
          <button
            aria-label={phone ? "Show at desktop width" : "Show at phone width"}
            className={cn(TAB, TAB_OFF, "hidden px-2 md:block")}
            onClick={() => setPhone((p) => !p)}
            type="button"
          >
            {phone ? (
              <Monitor className="size-4" />
            ) : (
              <Smartphone className="size-4" />
            )}
          </button>
          <button
            aria-label="Switch theme"
            className={cn(TAB, TAB_OFF, "px-2")}
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            type="button"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </button>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-3 pt-6 pb-24 md:px-6">
        <div
          aria-label="Direction"
          className="flex flex-wrap gap-1"
          role="group"
        >
          {set.variants.map((v, i) => (
            <button
              aria-pressed={i === at.variant}
              className={cn(TAB, i === at.variant ? TAB_ON : TAB_OFF)}
              key={v.name}
              onClick={() => go(at.set, i)}
              type="button"
            >
              {LETTERS[i]}. {v.name}
            </button>
          ))}
        </div>
        <p className="mt-4 max-w-2xl text-pretty text-black/60 text-sm leading-relaxed dark:text-white/60">
          {note}{" "}
          <span className="text-black/45 dark:text-white/45">{cost}</span>
        </p>
        <div
          className={cn("mt-8", phone && "mx-auto w-[375px]")}
          data-stage
          key={`${set.slug}-${name}`}
        >
          <Demo />
        </div>
      </div>
    </main>
  );
}
