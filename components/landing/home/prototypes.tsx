"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Gallery, type GalleryLayout } from "./gallery";
import type { Part } from "./parts";
import { PROTOTYPES, type PrototypeId } from "./prototype-ids";

const BIG = 900;

/** The room (px) each part takes on these pages: chat parts at their card's height. */
const ROOM: Record<string, number> = {
  "ai-attachment": 424,
  "ai-checkout": 492,
  "ai-code-run": 672,
  "ai-connect": 488,
  "ai-handoff": 440,
  "ai-loading": 180,
  "ai-order-status": 520,
  "ai-schedule": 524,
  "ai-send": 544,
  "ai-token-alternatives": 308,
  "ai-tool-calls": 272,
  "amount-pad": 420,
  "boarding-pass": 350,
  "liquid-slider": 370,
  "metric-card": 470,
  "receipt-printer": 490,
  "slide-to-confirm": 160,
  "smooth-tab": 280,
  "spending-ring": 430,
  "stay-picker": 500,
  "uptime-card": 370,
};

const col = (...names: string[]) =>
  names.map((name) => ({ name, room: ROOM[name] ?? 400 }));

/** Today's shelf, for the pages that keep it. */
const SHELF_TODAY = [
  { name: "ai-loading", room: 180, width: 360 },
  { name: "smooth-tab", room: 280, width: 340 },
  { name: "now-playing", room: 264, width: 280 },
  { name: "ai-composer", room: 191, width: 576 },
  { name: "ai-voice", room: 200, width: 280 },
  { name: "ai-tool-calls", room: 220, width: 360 },
  { name: "ai-token-alternatives", room: 270, width: 360 },
];

/** Room for a chat window on the shelf: the newest messages, not the whole turn. */
const WINDOW = 420;

const LAYOUTS: Record<PrototypeId, GalleryLayout> = {
  // A: the page as it is; the four new chat parts take the gallery's first
  // two rows, in place of two parts the shelf already shows.
  a: {
    shelf: SHELF_TODAY,
    sections: [
      {
        id: "live",
        columns: [
          col(
            "ai-connect",
            "spending-ring",
            "ai-checkout",
            "liquid-slider",
            "stay-picker"
          ),
          col(
            "receipt-printer",
            "ai-code-run",
            "metric-card",
            "ai-tool-calls",
            "ai-token-alternatives"
          ),
          col(
            "ai-schedule",
            "boarding-pass",
            "ai-handoff",
            "uptime-card",
            "ai-order-status"
          ),
        ],
      },
    ],
  },
  // B: the four chat parts stand either side of the composer on the shelf,
  // each a chat window holding its newest messages.
  b: {
    shelf: [
      { name: "now-playing", room: 264, width: 280 },
      { name: "ai-connect", room: WINDOW, width: 380, latest: true },
      { name: "ai-schedule", room: WINDOW, width: 380, latest: true },
      { name: "ai-composer", room: 191, width: 576 },
      { name: "ai-code-run", room: WINDOW, width: 380, latest: true },
      { name: "ai-handoff", room: WINDOW, width: 380, latest: true },
      { name: "ai-voice", room: 200, width: 280 },
    ],
    sections: [
      {
        id: "live",
        columns: [
          col(
            "ai-checkout",
            "spending-ring",
            "ai-token-alternatives",
            "smooth-tab",
            "ai-send"
          ),
          col(
            "receipt-printer",
            "ai-tool-calls",
            "metric-card",
            "ai-attachment",
            "liquid-slider"
          ),
          col(
            "ai-order-status",
            "boarding-pass",
            "ai-loading",
            "stay-picker",
            "uptime-card"
          ),
        ],
      },
    ],
  },
  // C: a short band of the four, read like one chat column, between the
  // shelf and today's gallery.
  c: {
    shelf: SHELF_TODAY,
    sections: [
      {
        id: "in-chat",
        title: "Inside the chat.",
        lead: "Replies that do the work: connect an app, run the code, book the time, bring in a person.",
        maxWidth: 880,
        columns: [
          col("ai-code-run", "ai-connect"),
          col("ai-schedule", "ai-handoff"),
        ],
      },
      {
        id: "live",
        title: "And the app around it.",
        lead: "Everything here is live. Point at one to see what it is.",
        columns: [
          col(
            "ai-checkout",
            "spending-ring",
            "ai-token-alternatives",
            "smooth-tab",
            "ai-send"
          ),
          col(
            "receipt-printer",
            "ai-tool-calls",
            "metric-card",
            "ai-attachment",
            "liquid-slider"
          ),
          col(
            "ai-order-status",
            "boarding-pass",
            "ai-loading",
            "stay-picker",
            "uptime-card"
          ),
        ],
      },
    ],
  },
  // D: the gallery split the way the headline is: AI, then UI. More parts
  // than today (9 + 9 under the shelf's 7).
  d: {
    shelf: SHELF_TODAY,
    sections: [
      {
        id: "ai",
        title: "AI, inside the chat.",
        lead: "Each one is a turn in a conversation: the ask, then a reply that does the work.",
        columns: [
          col("ai-connect", "ai-checkout", "ai-attachment"),
          col("ai-code-run", "ai-tool-calls", "ai-send"),
          col("ai-schedule", "ai-handoff", "ai-order-status"),
        ],
      },
      {
        id: "ui",
        title: "UI, for the app around it.",
        lead: "Cards, inputs and controls, live. Point at one to see what it is.",
        columns: [
          col("receipt-printer", "liquid-slider", "uptime-card"),
          col("spending-ring", "amount-pad", "slide-to-confirm", "metric-card"),
          col("boarding-pass", "stay-picker", "smooth-tab"),
        ],
      },
    ],
  },
  measure: {
    sections: [
      {
        id: "measure",
        columns: [
          [
            { name: "ai-connect", room: BIG },
            { name: "ai-schedule", room: BIG },
            { name: "ai-checkout", room: BIG },
            { name: "ai-send", room: BIG },
          ],
          [
            { name: "ai-code-run", room: BIG },
            { name: "ai-handoff", room: BIG },
            { name: "ai-tool-calls", room: BIG },
          ],
          [
            { name: "ai-order-status", room: BIG },
            { name: "ai-attachment", room: BIG },
            { name: "ai-token-alternatives", room: BIG },
          ],
        ],
      },
    ],
  },
};

export function Prototype({ id, parts }: { id: PrototypeId; parts: Part[] }) {
  const [cards, setCards] = useState(true);
  return (
    <>
      <nav
        aria-label="Prototypes"
        className="sticky top-16 z-50 mx-auto mt-3 flex w-fit max-w-[calc(100vw-24px)] items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full bg-white/90 p-1 text-[12.5px] shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_4px_12px_-6px_rgb(0_0_0/0.15)] backdrop-blur dark:bg-neutral-900/90 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
      >
        {PROTOTYPES.filter((p) => p.id !== "measure").map((p) => (
          // Plain links, so each page loads fresh and its arrival plays.
          <a
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors duration-150",
              p.id === id
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
            )}
            href={`/prototypes/${p.id}`}
            key={p.id}
          >
            {p.label}
          </a>
        ))}
        <span className="mx-1 h-4 w-px bg-black/10 dark:bg-white/15" />
        <button
          aria-pressed={cards}
          className="rounded-full px-3 py-1.5 text-black/60 transition-colors duration-150 hover:text-black dark:text-white/60 dark:hover:text-white"
          onClick={() => setCards((on) => !on)}
          type="button"
        >
          Chat cards {cards ? "on" : "off"}
        </button>
      </nav>
      <Gallery layout={{ ...LAYOUTS[id], chatCards: cards }} parts={parts} />
    </>
  );
}
