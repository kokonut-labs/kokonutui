import "@/components/landing/home/home.css";
import "@/components/landing/sponsor/sponsor.css";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  GRID,
  INK,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import {
  BOOK_URL,
  FIT,
  MAILTO,
  PRICE,
} from "@/components/landing/sponsor/data";
import { PLACES } from "@/components/landing/sponsor/sketches";
import { CONTACT_EMAIL } from "@/components/layout/legal-page";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor (C, rate card)",
  robots: { index: false },
};

/** The rate card's lines: what the slot is, then what it reaches. */
const ITEMS = [
  { label: "Homepage, under the hero", value: "Included" },
  { label: "End of every component page", value: "100+ pages" },
  { label: "Visitors a month", value: "50K+" },
  { label: "Page views a month", value: "750K+" },
  { label: "Stars on GitHub", value: "2.4K+" },
  { label: "Your pitch on hover", value: "Included" },
  { label: "Term", value: "Month to month" },
];

const FAINT = "text-black/50 dark:text-white/50";
const RULE = "my-5 border-black/25 border-t border-dashed dark:border-white/25";

/**
 * Prototype C, "Rate card". The offer is a printed slip: every line of what
 * the slot is and reaches, a total, and a red stamp saying the one slot is
 * open. The headline and the live line sit beside it. On arrival the card
 * prints from the top down, then the stamp lands on it.
 */
export default function SponsorRateCard() {
  return (
    <div className="mx-auto w-full max-w-[1080px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-[1fr_400px] md:gap-16">
        <div className="md:pt-6">
          <h1
            className={cn(
              "home-enter text-balance font-semibold text-[clamp(36px,5.5vw,60px)] leading-[1] tracking-[-0.045em]",
              INK
            )}
            style={enter(0)}
          >
            One line. Every component. One slot.
          </h1>
          <p
            className={cn(
              "home-enter mt-5 max-w-[500px] text-pretty text-[17px] leading-[1.55]",
              SOFT
            )}
            style={enter(1)}
          >
            Kokonut UI is free and open source. A few products pay for that, and
            they sit in one quiet line on the pages people come here for. Here
            is everything the slot comes with.
          </p>
          <figure
            className={cn("home-enter mt-10 border", LINE)}
            style={enter(2)}
          >
            <div
              className={cn(
                "flex min-h-[180px] items-center justify-center px-5 py-10",
                CELL
              )}
            >
              <KeptFreeBy placement="sponsor-page" />
            </div>
            <figcaption className={cn("border-t px-4 py-2.5", LINE, META)}>
              What you are buying, live. Point at a logo to see its pitch.
            </figcaption>
          </figure>
          <p
            className={cn(
              "mt-6 max-w-[500px] text-[14px] leading-relaxed",
              SOFT
            )}
          >
            {FIT}
          </p>
        </div>

        <div className="relative">
          <div className="sponsor-print sponsor-ticket bg-neutral-100 px-7 pt-9 pb-10 dark:bg-neutral-900">
            <div className={cn(MONO, "text-[12.5px]", INK)}>
              <div className="flex justify-between">
                <span>Kokonut UI</span>
                <span className={FAINT}>Slot 01 of 01</span>
              </div>
              <div className={cn("mt-1", FAINT)}>
                Sponsor rate card, December 2026
              </div>
              <div className={RULE} />
              <ul className="flex flex-col gap-2.5">
                {ITEMS.map((item) => (
                  <li className="flex items-baseline gap-2" key={item.label}>
                    <span className="shrink-0 text-black/70 dark:text-white/70">
                      {item.label}
                    </span>
                    <span
                      aria-hidden
                      className="mb-[3px] flex-1 border-black/25 border-b border-dotted dark:border-white/25"
                    />
                    <span className="shrink-0">{item.value}</span>
                  </li>
                ))}
              </ul>
              <div className={RULE} />
              <div className="flex items-baseline justify-between">
                <span className="text-black/70 dark:text-white/70">Total</span>
                <span className="font-sans font-semibold text-[34px] tracking-[-0.045em]">
                  {PRICE}
                  <span
                    className={cn(
                      "font-normal text-[14px] tracking-normal",
                      FAINT
                    )}
                  >
                    {" "}
                    / month
                  </span>
                </span>
              </div>
            </div>
            <a
              className={cn(
                "mt-6 flex h-12 items-center justify-between bg-[#FF2D55] px-5 font-medium text-[14px] text-white hover:bg-[#E6264B]",
                EASE_COLORS,
                FOCUS
              )}
              href={BOOK_URL}
            >
              Book the slot
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
            <a
              className={cn(
                MONO,
                "mt-3 block text-center text-[12px] text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white",
                EASE_COLORS,
                FOCUS
              )}
              href={MAILTO}
            >
              or write to {CONTACT_EMAIL}
            </a>
          </div>
          <span
            aria-hidden
            className={cn(
              MONO,
              "sponsor-stamp pointer-events-none absolute top-20 right-6 -rotate-[9deg] border-2 border-[#FF2D55] px-2.5 py-1 font-semibold text-[#FF2D55] text-[13px]"
            )}
          >
            1 slot open
          </span>
        </div>
      </div>

      <section className="mt-24">
        <h2 className={cn("font-semibold text-[22px] tracking-[-0.02em]", INK)}>
          Where it shows
        </h2>
        <ul
          className={cn(
            "mt-5 grid grid-cols-1 border sm:grid-cols-2",
            GRID,
            LINE
          )}
        >
          {PLACES.map(({ name, where, Sketch }) => (
            <li className={cn("flex flex-col", CELL)} key={name}>
              <div aria-hidden className="h-[200px]">
                <Sketch />
              </div>
              <div className={cn("border-t px-5 py-4", LINE)}>
                <p className={cn("font-medium text-[15px]", INK)}>{name}</p>
                <p className={cn("mt-0.5 text-[14px] leading-snug", SOFT)}>
                  {where}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
