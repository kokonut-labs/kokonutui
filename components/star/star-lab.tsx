"use client";

import { useEffect, useState } from "react";
import { MONO } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

/**
 * PROTOTYPE ONLY: delete with the `data-hero` block in globals.css before any
 * of this merges. A small switch between the designs of the hero's Star
 * button and of the header's right side, so they can be compared on the real
 * page and mixed. `?hero=1|2|3&header=1|2|3` sets them from the URL, `?star=off`
 * shows the site as it is today, and the choice is kept for the tab.
 */
const DESIGNS = ["1", "2", "3"] as const;
type Design = (typeof DESIGNS)[number];

interface Choice {
  hero: Design;
  head: Design;
  /** The site as it is today. */
  off: boolean;
}

const STORE = "star-lab-2";

function isDesign(value: unknown): value is Design {
  return DESIGNS.includes(value as Design);
}

function stored(): Partial<Choice> {
  try {
    return JSON.parse(window.sessionStorage.getItem(STORE) ?? "{}");
  } catch {
    return {};
  }
}

export function StarLab() {
  const [choice, setChoice] = useState<Choice | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const saved = stored();
    const hero = params.get("hero") ?? saved.hero;
    const head = params.get("header") ?? saved.head;
    const off = params.has("star")
      ? params.get("star") === "off"
      : !(params.has("hero") || params.has("header")) && saved.off === true;
    setChoice({
      hero: isDesign(hero) ? hero : "1",
      head: isDesign(head) ? head : "1",
      off,
    });
  }, []);

  useEffect(() => {
    if (!choice) {
      return;
    }
    window.sessionStorage.setItem(STORE, JSON.stringify(choice));
    const root = document.documentElement;
    if (choice.off) {
      root.removeAttribute("data-hero");
      root.removeAttribute("data-head");
    } else {
      root.dataset.hero = choice.hero;
      root.dataset.head = choice.head;
    }
  }, [choice]);

  if (!choice) {
    return null;
  }

  const row = (label: string, key: "hero" | "head") => (
    <div className="flex items-center gap-0.5">
      <span className="w-[52px] px-2">{label}</span>
      {DESIGNS.map((design) => {
        const on = !choice.off && choice[key] === design;
        return (
          <button
            aria-pressed={on}
            className={cn(SEGMENT, on ? SEGMENT_ON : SEGMENT_OFF)}
            key={design}
            onClick={() => setChoice({ ...choice, [key]: design, off: false })}
            type="button"
          >
            {design}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className={cn(
        MONO,
        "fixed right-3 bottom-3 z-[90] flex items-center gap-1 rounded-2xl bg-white p-1 text-[11px] text-black/60 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_6px_16px_-6px_rgb(0_0_0/0.25)] dark:bg-neutral-900 dark:text-white/60 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
      )}
      data-nosnippet
    >
      <div className="flex flex-col gap-0.5">
        {row("Hero", "hero")}
        {row("Header", "head")}
      </div>
      <button
        aria-pressed={choice.off}
        className={cn(
          SEGMENT,
          "h-auto self-stretch",
          choice.off ? SEGMENT_ON : SEGMENT_OFF
        )}
        onClick={() => setChoice({ ...choice, off: !choice.off })}
        title="The site as it is today"
        type="button"
      >
        Now
      </button>
    </div>
  );
}

const SEGMENT =
  "h-6 min-w-6 rounded-full px-2 transition-colors duration-150 ease-out";
const SEGMENT_ON = "bg-black text-white dark:bg-white dark:text-black";
const SEGMENT_OFF =
  "hover:bg-black/[0.06] hover:text-black dark:hover:bg-white/10 dark:hover:text-white";
