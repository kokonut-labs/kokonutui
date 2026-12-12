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
import {
  BOOK_URL,
  FACTS,
  FIT,
  INCLUDED,
  MAILTO,
  PRICE,
  TRAFFIC_SOURCE,
} from "@/components/landing/sponsor/data";
import { Placements } from "@/components/landing/sponsor/placements";
import { TryTheLine } from "@/components/landing/sponsor/try-the-line";
import { CONTACT_EMAIL } from "@/components/layout/legal-page";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor",
  description:
    "Put your product in the one sponsor line on Kokonut UI: under the homepage hero and at the end of every component page.",
  alternates: { canonical: "/sponsor" },
};

const H2 = cn("font-medium text-[13.5px]", INK);
const LINK = cn(
  "underline decoration-black/25 underline-offset-4 hover:text-black hover:decoration-black/60 dark:decoration-white/30 dark:hover:text-white dark:hover:decoration-white/70",
  EASE_COLORS,
  FOCUS
);

/**
 * What "Your logo" in the sponsor line opens. One narrow column, at the
 * size of the docs: the line itself at its real size, with a bar that types
 * the visitor's own product into the open slot, in red; the traffic; the two
 * places it shows; what comes with it; and the price with a way to book.
 * It arrives in one short cascade, then the slot types "Your product".
 */
export default function SponsorPage() {
  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <p className={cn("home-enter", META)} style={enter(0)}>
        Sponsor · one slot open
      </p>
      <h1
        className={cn(
          "home-enter mt-3 text-balance font-semibold text-[32px] leading-[1.1] tracking-[-0.035em]",
          INK
        )}
        style={enter(1)}
      >
        See your product in the line.
      </h1>
      <p
        className={cn(
          "home-enter mt-3 max-w-[520px] text-pretty text-[15px] leading-[1.6]",
          SOFT
        )}
        style={enter(2)}
      >
        Kokonut UI is free and open source. A few products pay for that, and
        they sit in one quiet line under the homepage hero and at the end of
        every component page. Type yours in.
      </p>

      <div className="home-enter mt-8" style={enter(3)}>
        <TryTheLine />
      </div>

      <section className="mt-14">
        <h2 className={H2}>Who sees it</h2>
        <ul
          aria-label="Traffic"
          className={cn(
            "mt-3 grid grid-cols-2 border sm:grid-cols-4",
            GRID,
            LINE
          )}
        >
          {FACTS.map((fact) => (
            <li className={cn("px-3.5 pt-3 pb-3", CELL)} key={fact.label}>
              <p
                className={cn(
                  "font-semibold text-[20px] tabular-nums tracking-[-0.03em]",
                  INK
                )}
              >
                {fact.value}
              </p>
              <p className={cn("mt-0.5 text-[12.5px] leading-snug", SOFT)}>
                {fact.label}
              </p>
            </li>
          ))}
        </ul>
        <p className={cn("mt-2", META)}>{TRAFFIC_SOURCE}</p>
      </section>

      <section className="mt-14">
        <h2 className={H2}>Where it shows</h2>
        <Placements className="mt-3" />
      </section>

      <section className="mt-14">
        <h2 className={H2}>What you get</h2>
        <ul className={cn("mt-3 border-t", LINE)}>
          {INCLUDED.map((item, index) => (
            <li
              className={cn(
                "flex gap-3 border-b py-2.5 text-[14px] leading-snug",
                LINE,
                SOFT
              )}
              key={item}
            >
              <span
                className={cn(
                  MONO,
                  "pt-px text-[#FF2D55] text-[11px] tabular-nums"
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {item}
            </li>
          ))}
        </ul>
        <p className={cn("mt-4 text-[13px] leading-relaxed", SOFT)}>{FIT}</p>
      </section>

      <section
        className={cn(
          "mt-14 flex flex-col gap-4 border px-4 py-4 sm:flex-row sm:items-center sm:justify-between",
          LINE
        )}
      >
        <div>
          <p className={cn("font-semibold text-[15px]", INK)}>
            {PRICE}
            <span className={cn("font-normal", SOFT)}>
              {" "}
              / month, month to month
            </span>
          </p>
          <p className={cn("mt-0.5 text-[13px]", SOFT)}>
            Questions first?{" "}
            <a className={LINK} href={MAILTO}>
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        <a
          className={cn(
            "flex h-9 shrink-0 items-center justify-between gap-3 bg-[#FF2D55] px-3.5 font-medium text-[13px] text-white hover:bg-[#E6264B]",
            EASE_COLORS,
            FOCUS
          )}
          href={BOOK_URL}
        >
          Book the slot
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </section>
    </div>
  );
}
