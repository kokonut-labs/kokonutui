import type { Metadata } from "next";
import type { ReactNode } from "react";
import OldLoader from "@/components/kokonutui/loader";
import StackedEmptyState from "@/components/kokonutui/stacked-empty-state";
import TeamSelector from "@/components/kokonutui/team-selector";
import TipSelector from "@/components/kokonutui/tip-selector";
import {
  CELL,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import { DatePickerDemo, LoaderDemo } from "./demos";
import NoResults from "./no-results";
import PlanCalculator from "./plan-calculator";

export const metadata: Metadata = {
  title: "Inputs and Feedback: old and new",
  robots: "noindex, nofollow",
};

const SWAPS: {
  id: string;
  from: string;
  to: string;
  why: string;
  before: ReactNode;
  after: ReactNode;
}[] = [
  {
    id: "loader",
    from: "Loader",
    to: "Loader, new design",
    why: "Same name and page. Six patterns on one grid of square pixels, and the same pixels draw a check or a cross at the end.",
    before: <OldLoader />,
    after: <LoaderDemo />,
  },
  {
    id: "no-results",
    from: "Stacked Empty State",
    to: "No Results",
    why: "A search that finds nothing strikes out the slips. Point at the suggestion and the letters move to spell it right.",
    before: <StackedEmptyState />,
    after: <NoResults />,
  },
  {
    id: "date-picker",
    from: "Tip Selector",
    to: "Date Picker",
    why: "The single-date field the free site lacks. Open it, then point at a shortcut to see which day it lands on.",
    before: <TipSelector />,
    after: <DatePickerDemo />,
  },
  {
    id: "plan-calculator",
    from: "Team Selector",
    to: "Plan Calculator",
    why: "Slide along the bars to set the seats. The cheapest plan for that size takes over by itself.",
    before: <TeamSelector pricePerSeat={12} />,
    after: <PlanCalculator />,
  },
];

function Stage({
  tag,
  name,
  fresh = false,
  children,
}: {
  tag: string;
  name: string;
  fresh?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", CELL)}>
      <p className="flex items-baseline gap-3 px-4 pt-4 md:px-5">
        <span className={cn(META, fresh && LEAF)}>{tag}</span>
        <span className={cn("font-medium text-[15px]", INK)}>{name}</span>
      </p>
      <div className="flex min-h-[420px] flex-1 items-center justify-center px-3 py-10 md:px-8">
        {children}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className={cn("min-h-screen px-4 py-12 md:px-8 md:py-16", CELL)}>
      <div className="mx-auto max-w-[1240px]">
        <h1
          className={cn(
            "font-semibold text-[32px] leading-tight tracking-[-0.035em] md:text-[44px]",
            INK
          )}
        >
          Inputs and Feedback, old and new
        </h1>
        <p className={cn("mt-3 text-[16px]", SOFT)}>
          Four components to swap. Everything here works, so try both sides.
        </p>

        {SWAPS.map((swap) => (
          <section className="mt-14 scroll-mt-8" id={swap.id} key={swap.id}>
            <h2
              className={cn(
                "font-semibold text-[21px] tracking-[-0.02em]",
                INK
              )}
            >
              {swap.to}
            </h2>
            <p className={cn("mt-1 max-w-[70ch] text-[15px] leading-6", SOFT)}>
              {swap.why}
            </p>
            <div
              className={cn(
                "mt-5 grid border lg:grid-cols-[2fr_3fr]",
                LINE,
                GRID
              )}
            >
              <Stage name={swap.from} tag="Now">
                {swap.before}
              </Stage>
              <Stage fresh name={swap.to} tag="New">
                {swap.after}
              </Stage>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
