"use client";

import { useTheme } from "next-themes";
import { type ComponentType, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import BarArrange from "./bar-arrange";
import BarDrill from "./bar-drill";
import BarGoal from "./bar-goal";
import CandleLive from "./candle-live";
import CandleOpen from "./candle-open";
import CandleTrade from "./candle-trade";
import { Segmented } from "./kit";
import LineGoal from "./line-goal";
import LineLabels from "./line-labels";
import LineRebase from "./line-rebase";
import RadarCompare from "./radar-compare";
import RadarLayers from "./radar-layers";
import RadarMatch from "./radar-match";
import SankeyBudget from "./sankey-budget";
import SankeyLive from "./sankey-live";
import SankeyTrace from "./sankey-trace";

interface Option {
  name: string;
  try: string;
  wins: string;
  costs: string;
  view: ComponentType;
}

const CHARTS: { id: string; name: string; options: Option[] }[] = [
  {
    id: "line",
    name: "Line Chart",
    options: [
      {
        name: "Riding labels",
        try: "Move across the chart. The names follow the lines and overtake each other.",
        wins: "Several series, no legend to look up. The most general of the three.",
        costs: "Gets crowded past five lines.",
        view: LineLabels,
      },
      {
        name: "Start from any day",
        try: "Drag the date. Every line starts again from zero there.",
        wins: "Comparing growth: investments, products, cities.",
        costs: "Shows change, not absolute numbers.",
        view: LineRebase,
      },
      {
        name: "Goal",
        try: "Drag the round handle up, down or sideways.",
        wins: "Targets and forecasts. Answers “will we make it?”.",
        costs: "One line only.",
        view: LineGoal,
      },
    ],
  },
  {
    id: "bar",
    name: "Bar Chart",
    options: [
      {
        name: "Rearrange",
        try: "Switch between the three layouts, or press a plan to move it to the bottom.",
        wins: "Stacked, grouped and 100% bars in one part.",
        costs: "The most familiar looking of the three.",
        view: BarArrange,
      },
      {
        name: "Goal line",
        try: "Drag the line up and down.",
        wins: "Habits, sales targets, quotas.",
        costs: "One series, needs a goal to make sense.",
        view: BarGoal,
      },
      {
        name: "Open a bar",
        try: "Press a month, then a day.",
        wins: "Year to month to day without leaving the chart.",
        costs: "Needs data at each level.",
        view: BarDrill,
      },
    ],
  },
  {
    id: "radar",
    name: "Radar Chart",
    options: [
      {
        name: "Compare two",
        try: "Pick another city.",
        wins: "Product, player or city comparisons.",
        costs: "Two at a time.",
        view: RadarCompare,
      },
      {
        name: "Find a match",
        try: "Drag any corner of the shape.",
        wins: "Finders and quizzes: coffee, wine, skincare, roles.",
        costs: "An input more than a report.",
        view: RadarMatch,
      },
      {
        name: "Through time",
        try: "Drag the stack to turn it, or press a quarter.",
        wins: "How a profile changed. The most striking one.",
        costs: "Slower to read exact values.",
        view: RadarLayers,
      },
    ],
  },
  {
    id: "candle",
    name: "Candlestick Chart",
    options: [
      {
        name: "Trading view",
        try: "Drag to pan, pinch to zoom, hover to read a day.",
        wins: "The chart traders expect: live price, volume, ranges.",
        costs: "Closest to charts that already exist.",
        view: CandleLive,
      },
      {
        name: "Open a candle",
        try: "Press another candle.",
        wins: "Explains a candle by showing the day inside it.",
        costs: "Room for about a month of days.",
        view: CandleOpen,
      },
      {
        name: "Plan a trade",
        try: "Drag the target, entry or stop.",
        wins: "Order tickets and trading apps.",
        costs: "Only useful where people trade.",
        view: CandleTrade,
      },
    ],
  },
  {
    id: "sankey",
    name: "Sankey Chart",
    options: [
      {
        name: "Follow the money",
        try: "Hover or press any part.",
        wins: "Income statements, energy, budgets. The general one.",
        costs: "Tight on phones past four columns.",
        view: SankeyTrace,
      },
      {
        name: "Rebalance",
        try: "Drag Rent or Food up and down.",
        wins: "Budgets and allocation, where people try things out.",
        costs: "One total split into parts.",
        view: SankeyBudget,
      },
      {
        name: "Live flow",
        try: "Press a source on the left.",
        wins: "Traffic and funnels. Moves on its own, great on the homepage.",
        costs: "Always animating.",
        view: SankeyLive,
      },
    ],
  },
];
const WIDTHS = ["Phone", "Card", "Wide"] as const;
const SIZE = { Phone: "max-w-[350px]", Card: "max-w-xl", Wide: "max-w-3xl" };

function Theme() {
  const { resolvedTheme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const value = ready && resolvedTheme === "dark" ? "Dark" : "Light";
  return (
    <Segmented
      label="Theme"
      onChange={(v) => setTheme(v.toLowerCase())}
      options={["Light", "Dark"] as const}
      value={value}
    />
  );
}

export default function Compare() {
  const [size, setSize] = useState<(typeof WIDTHS)[number]>("Card");
  return (
    <main className="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100">
      <header className="sticky top-0 z-20 border-zinc-200 border-b bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-[1880px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-8">
          <h1 className="font-medium text-sm">Charts</h1>
          <nav className="flex flex-wrap gap-x-4 text-sm">
            {CHARTS.map((c) => (
              <a
                className="rounded text-zinc-500 outline-none hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
                href={`#${c.id}`}
                key={c.id}
              >
                {c.name.replace(" Chart", "")}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex gap-2">
            <Segmented
              className="max-sm:hidden"
              label="Card width"
              onChange={setSize}
              options={WIDTHS}
              value={size}
            />
            <Theme />
          </div>
        </div>
      </header>
      {CHARTS.map((chart) => (
        <section
          className="mx-auto max-w-[1880px] scroll-mt-14 border-zinc-200 border-b px-4 py-14 last:border-0 sm:px-8 dark:border-zinc-900"
          id={chart.id}
          key={chart.id}
        >
          <h2 className="font-semibold text-2xl tracking-tight">
            {chart.name}
          </h2>
          <div
            className={cn(
              "mt-8 grid items-start gap-x-8 gap-y-14",
              size !== "Wide" && "lg:grid-cols-2 min-[1480px]:grid-cols-3"
            )}
          >
            {chart.options.map((option, i) => (
              <article
                className={cn("min-w-0", SIZE[size])}
                id={`${chart.id}-${"abc"[i]}`}
                key={option.name}
              >
                <h3 className="flex items-baseline gap-2 font-medium">
                  <span className="text-zinc-400 dark:text-zinc-500">
                    {"ABC"[i]}
                  </span>
                  {option.name}
                </h3>
                <p className="mt-1 mb-4 min-h-10 text-pretty text-sm text-zinc-500 dark:text-zinc-400">
                  {option.try}
                </p>
                <div data-shot={`${chart.id}-${"abc"[i]}`}>
                  <option.view />
                </div>
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-zinc-500 dark:text-zinc-400">Good for</dt>
                  <dd>{option.wins}</dd>
                  <dt className="text-zinc-500 dark:text-zinc-400">Cost</dt>
                  <dd>{option.costs}</dd>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
