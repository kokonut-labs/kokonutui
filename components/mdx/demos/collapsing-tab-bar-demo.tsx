"use client";

import { type ReactNode, useRef } from "react";
import CollapsingTabBar from "@/components/kokonutui/collapsing-tab-bar";

const PLACES = [
  ["Hand-pulled noodles", "Noodle house · 0.4 km", 12],
  ["Charcoal chicken", "Grill · 0.9 km", 18],
  ["Tofu stew set", "Korean · 1.1 km", 16],
  ["Smoked brisket roll", "Sandwiches · 1.3 km", 20],
  ["Miso eggplant bowl", "Japanese · 1.6 km", 24],
  ["Green papaya salad", "Thai · 1.8 km", 22],
  ["Brown butter gnocchi", "Italian · 2.0 km", 28],
  ["Mapo tofu", "Sichuan · 2.2 km", 26],
  ["Lamb skewers", "Grill · 2.4 km", 31],
  ["Black sesame latte", "Cafe · 2.5 km", 19],
  ["Soft shell tacos", "Mexican · 2.7 km", 34],
  ["Buckwheat crepe", "French · 2.9 km", 30],
] as const;

function Screen({ children, bar }: { children: ReactNode; bar: ReactNode }) {
  return (
    <div className="relative h-[540px] w-full max-w-[360px] overflow-hidden rounded-[36px] bg-zinc-50 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-zinc-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-60% from-zinc-50 to-transparent dark:from-zinc-950"
      />
      <div className="absolute inset-x-3 bottom-3 z-10">{bar}</div>
    </div>
  );
}

/** A list to scroll, with the bar floating over it. */
export default function CollapsingTabBarDemo() {
  const scroller = useRef<HTMLElement>(null);
  return (
    <Screen bar={<CollapsingTabBar scrollRef={scroller} />}>
      <section
        aria-label="Places near you"
        className="h-full overflow-y-auto overscroll-contain rounded-[inherit] px-5 pt-7 pb-44 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-inset dark:focus-visible:ring-zinc-50"
        ref={scroller}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a focusable scroller is how keyboard users scroll the list
        tabIndex={0}
      >
        <p className="font-semibold text-[24px] text-zinc-950 tracking-tight dark:text-zinc-50">
          Near you
        </p>
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {PLACES.map(([name, place, minutes]) => (
            <li className="flex items-center gap-3 py-3.5" key={name}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-[15px] text-zinc-900 dark:text-zinc-50">
                  {name}
                </span>
                <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                  {place}
                </span>
              </span>
              <span className="text-[13px] text-zinc-600 tabular-nums dark:text-zinc-400">
                {minutes} min
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  );
}
