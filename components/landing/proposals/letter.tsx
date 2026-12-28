"use client";

import Link from "next/link";
import { lazy, type ReactNode, Suspense } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { InlineLink } from "../home/actions";
import { useNearViewport } from "../home/live";
import { ProSection } from "../home/pro-section";
import { FOCUS, MONO } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Exhibit, Name, type Shown } from "./kit";

const BalloonText = lazy(() =>
  import("@/components/kokonutui/balloon-text").then((mod) => ({
    default: mod.BalloonText,
  }))
);

// The January email's own inks (Pro's lib/mail/styles.ts), and a dark pair.
const RED = "text-[#E8264B] dark:text-[#FF4D6D]";
const EMAIL_INK = "text-[#1A1917] dark:text-[#F4F3F0]";
const BODY = "text-[#4A4945] dark:text-[#B9B7B1]";
const QUIET = "text-[#767470] dark:text-[#8F8D88]";

type Item = Shown & { span: string };

interface Chapter {
  title: string;
  note: string;
  parts: Item[];
}

const THIRD = "md:col-span-4";
const FULL = "md:col-span-12";

const CHAPTERS: Chapter[] = [
  {
    title: "Made for AI apps",
    note: "A picture that develops from your words, a voice agent that shows who is talking, and three chairs you can sort instead of a wall of text.",
    parts: [
      { name: "ai-image-generator", room: 443, span: THIRD },
      { name: "ai-voice-agent", room: 403, span: THIRD },
      { name: "ai-product-picks", room: 380, span: THIRD },
    ],
  },
  {
    title: "Tables, boards and charts",
    note: "Two new categories, Data and Charts. Drag a deal and the forecast moves. Filter a table from the bars above its columns. Pick a day and every line starts from there.",
    parts: [
      { name: "kanban-board", room: 536, span: FULL },
      { name: "line-chart", room: 410, span: "md:col-span-5" },
      { name: "data-table", room: 540, span: "md:col-span-7" },
    ],
  },
  {
    title: "Everything a shop needs",
    note: "A product card, foil you scratch for a discount, a price that grows with the team, and plans that open one at a time.",
    parts: [
      { name: "product-card", room: 532, span: THIRD },
      { name: "scratch-card", room: 329, span: THIRD },
      { name: "plan-calculator", room: 418, span: THIRD },
      { name: "pricing-table", room: 484, span: FULL },
    ],
  },
  {
    title: "Forms people finish",
    note: "A color, a date and five things you like, each one quicker than typing it out.",
    parts: [
      { name: "color-picker", room: 432, span: THIRD },
      { name: "date-picker", room: 480, span: THIRD },
      { name: "tag-picker", room: 309, span: THIRD },
    ],
  },
  {
    title: "Ways around",
    note: "A sidebar you drag from full width down to icons, and two tab bars for phones.",
    parts: [
      { name: "sidebar", room: 560, span: FULL },
      { name: "curved-tab-bar", room: 96, span: "md:col-span-6" },
      { name: "mobile-tab-bar", room: 96, span: "md:col-span-6" },
    ],
  },
  {
    title: "The fun ones",
    note: "A ribbon that loops the loop, a house you draw back to its blueprint, and the weather.",
    parts: [
      { name: "text-marquee", room: 330, span: FULL },
      { name: "before-after-slider", room: 440, span: "md:col-span-7" },
      { name: "weather-card", room: 440, span: "md:col-span-5" },
    ],
  },
];

/**
 * 1. Letter. The January email as a page: its one left edge, red numbers in
 * mono, warm inks and black pill, with every picture replaced by the part.
 */
export function Letter({ added }: { added: number }) {
  return (
    <div className="mx-auto w-full max-w-[1088px] px-6 pt-14 pb-24 md:pt-20">
      <div className="max-w-[600px]">
        <p className={cn(MONO, "text-[13px] leading-5", RED)}>
          Kokonut UI · January 2027
        </p>
        <h1
          className={cn(
            "mt-3 font-medium text-[clamp(34px,6vw,52px)] leading-[1.08] tracking-[-0.035em]",
            EMAIL_INK
          )}
        >
          Happy new year.
          <br />
          <span className={QUIET}>
            Here are {added} new UI and AI components.
          </span>
        </h1>
        <p className={cn("mt-6 text-pretty text-[18px] leading-[1.6]", BODY)}>
          I'm Dorian, and I make Kokonut UI: open-source React components you
          copy into your project and keep. Everything on this page is live, so
          try it. Then add it with the <InlineLink href="/docs">CLI</InlineLink>
          ,{" "}
          <InlineLink href="/docs/agents#kokonut-ui-mcp-server">MCP</InlineLink>{" "}
          or{" "}
          <InlineLink href="/docs/agents#ask-your-agent">
            ask your agent
          </InlineLink>
          .
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Pill href="/docs">Browse components</Pill>
          <InlineLink href={siteConfig.links.github}>
            <span className={cn("text-[15px]", EMAIL_INK)}>Star on GitHub</span>
          </InlineLink>
        </div>
      </div>

      <figure className={cn("mt-14", QUIET)}>
        <Balloons />
        <div className={cn(MONO, "mt-3 flex gap-2 text-[13px]")}>
          <span className={RED}>▶</span>
          <Name className="text-[13px]" name="balloon-text" />
          <span>· give them a push</span>
        </div>
      </figure>

      <ol className="mt-20 flex flex-col gap-24 md:mt-28 md:gap-36">
        {CHAPTERS.map((chapter, i) => (
          <li key={chapter.title}>
            <div className="flex max-w-[640px] gap-5">
              <span
                aria-hidden
                className={cn(MONO, "pt-px text-[13px] leading-[30px]", RED)}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className={cn("text-pretty text-[18px] leading-[1.65]", BODY)}>
                <strong className={cn("font-semibold", EMAIL_INK)}>
                  {chapter.title}.
                </strong>{" "}
                {chapter.note}
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 items-end gap-x-8 gap-y-12 md:grid-cols-12">
              {chapter.parts.map(({ span, ...part }) => (
                <Exhibit {...part} className={span} key={part.name} />
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-24 max-w-[600px] md:mt-32">
        <Pill href="/docs/changelog">See all {added}</Pill>
        <p className={cn("mt-10 text-pretty text-[18px] leading-[1.6]", BODY)}>
          I'd love to see what you build this year, and to hear what's missing.
          Tell me{" "}
          <InlineLink href="https://x.com/dorianbaffier">on X</InlineLink>.
        </p>
        <p className={cn("mt-5 text-[18px]", EMAIL_INK)}>Dorian</p>
      </div>
      <KeptFreeBy
        align="start"
        className="mt-12 border-[#ECEBE7] border-t pt-8 dark:border-white/10"
        placement="kept-free-by"
      />
      <ProSection />
    </div>
  );
}

/** The email's picture, live: foil letters on the same quiet panel. */
function Balloons() {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div
      className="flex h-[260px] items-center overflow-hidden rounded-[20px] bg-[#EEECF0] px-4 md:h-[420px] dark:bg-[#1B1A1D]"
      ref={ref}
    >
      {near ? (
        <Suspense fallback={null}>
          <BalloonText color="#ff4f6e" size={270} text="2027" />
        </Suspense>
      ) : null}
    </div>
  );
}

function Pill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      className={cn(
        "inline-block rounded-full bg-[#1A1917] px-6 py-3 font-medium text-[16px] text-white hover:bg-[#3A3834] dark:bg-[#F4F3F0] dark:text-[#1A1917] dark:hover:bg-white",
        "transition-colors duration-150 ease-out",
        FOCUS
      )}
      href={href}
    >
      {children}
    </Link>
  );
}
