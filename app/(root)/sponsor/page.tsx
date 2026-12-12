import "@/components/landing/home/home.css";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  GRID,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { DitherField } from "@/components/landing/products/dither-field";
import { DitherNumber } from "@/components/landing/products/dither-number";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import {
  BOOK_URL,
  FACTS,
  FIT,
  INCLUDED,
  MAILTO,
  PRICE,
  TRAFFIC_SOURCE,
} from "@/components/landing/sponsor/data";
import { PLACES } from "@/components/landing/sponsor/sketches";
import { CONTACT_EMAIL } from "@/components/layout/legal-page";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor",
  description:
    "Put your product in the one sponsor line on Kokonut UI: under the homepage hero and at the end of every component page.",
  alternates: { canonical: "/sponsor" },
};

const PRIMARY = cn(
  "flex h-11 items-center justify-between gap-6 bg-black px-4 font-medium text-[14px] text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200",
  EASE_COLORS,
  FOCUS
);

/**
 * What "Your logo" in the sponsor line opens: the line itself, live, the
 * numbers behind it, where it shows, what a sponsor gets and how to book.
 * Drawn with the catalog's hairlines and square corners, and dithered where
 * it decorates. It arrives in one wave: the headline, its copy and buttons,
 * then the field spreads out from the line in the middle.
 */
export default function SponsorPage() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <h1
        className={cn(
          "home-enter text-balance font-semibold text-[clamp(34px,6vw,56px)] leading-[1] tracking-[-0.045em]",
          INK
        )}
        style={enter(0)}
      >
        Put your product beside every component.
      </h1>
      <p
        className={cn(
          "home-enter mt-5 max-w-[580px] text-pretty text-[17px] leading-[1.55]",
          SOFT
        )}
        style={enter(1)}
      >
        Kokonut UI is free and open source. A few products pay for that, and
        they sit in one quiet line: under the homepage hero and at the end of
        every component page. There&apos;s room for yours.
      </p>
      <div
        className="home-enter mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"
        style={enter(2)}
      >
        <a className={PRIMARY} href={BOOK_URL}>
          Book the slot
          <span className="font-normal opacity-60">{PRICE} / month</span>
        </a>
        <a
          className={cn(
            "text-[14px] underline decoration-black/25 underline-offset-4 hover:text-black hover:decoration-black/60 dark:decoration-white/30 dark:hover:text-white dark:hover:decoration-white/70",
            SOFT,
            EASE_COLORS,
            FOCUS
          )}
          href={MAILTO}
        >
          Ask a question first
        </a>
      </div>

      <figure className={cn("mt-14 border", LINE)}>
        <div
          className={cn(
            "relative flex min-h-[320px] items-center justify-center overflow-hidden px-5 py-14",
            CELL
          )}
        >
          <DitherField
            className="text-black/25 dark:text-white/20"
            intro
            introDelay={140}
          />
          <KeptFreeBy
            className="home-enter relative"
            placement="sponsor-page"
            style={enter(3)}
          />
        </div>
        <figcaption className={cn("border-t px-4 py-2.5", LINE, META)}>
          The line, live. Point at a logo to see its pitch.
        </figcaption>
      </figure>

      <section className="mt-20">
        <h2 className={cn("font-semibold text-[22px] tracking-[-0.02em]", INK)}>
          Who sees it
        </h2>
        <ul
          aria-label="Traffic"
          className={cn("mt-5 grid grid-cols-2 border", GRID, LINE)}
        >
          {FACTS.map((fact, index) => (
            <li
              className={cn("flex flex-col gap-3 px-5 pt-6 pb-5", CELL)}
              key={fact.label}
            >
              <DitherNumber
                className={cn("h-12 sm:h-16", INK)}
                // A wave across the grid: each figure a little closer behind
                // the one before it.
                delay={[0, 70, 120, 150][index]}
                value={fact.value}
              />
              <span className={cn("text-[14px] leading-snug", SOFT)}>
                {fact.label}
              </span>
            </li>
          ))}
        </ul>
        <p className={cn("mt-3", META)}>{TRAFFIC_SOURCE}</p>
      </section>

      <section className="mt-20">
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

      <section className="mt-20 grid grid-cols-1 gap-10 md:grid-cols-[1fr_280px]">
        <div>
          <h2
            className={cn("font-semibold text-[22px] tracking-[-0.02em]", INK)}
          >
            What you get
          </h2>
          <ul className={cn("mt-4 border-t", LINE)}>
            {INCLUDED.map((item) => (
              <li
                className={cn(
                  "border-b py-3 text-[15px] leading-snug",
                  LINE,
                  SOFT
                )}
                key={item}
              >
                {item}
              </li>
            ))}
          </ul>
          <p className={cn("mt-6 text-[14px] leading-relaxed", SOFT)}>{FIT}</p>
        </div>

        <aside className={cn("flex flex-col self-start border", LINE)}>
          <div className={cn("relative h-14 overflow-hidden", CELL)}>
            <DitherField
              className="text-black/25 dark:text-white/20"
              shape="fade"
            />
          </div>
          <div className={cn("flex flex-col gap-1 px-4 pt-2 pb-5", CELL)}>
            <span className={META}>One slot</span>
            <span
              className={cn(
                "font-semibold text-[32px] tracking-[-0.04em]",
                INK
              )}
            >
              {PRICE}
              <span
                className={cn("font-normal text-[15px] tracking-normal", SOFT)}
              >
                {" "}
                / month
              </span>
            </span>
          </div>
          <a className={PRIMARY} href={BOOK_URL}>
            Book the slot
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
          <a
            className={cn(
              "flex h-10 items-center justify-between border-t px-4 text-[13.5px] hover:text-black dark:hover:text-white",
              CELL,
              LINE,
              SOFT,
              EASE_COLORS,
              FOCUS
            )}
            href={MAILTO}
          >
            Email {CONTACT_EMAIL}
            <ArrowUpRight aria-hidden className="size-3.5" />
          </a>
          <Link
            className={cn(
              "flex h-10 items-center justify-between border-t px-4 text-[13.5px] hover:text-black dark:hover:text-white",
              CELL,
              LINE,
              SOFT,
              EASE_COLORS,
              FOCUS
            )}
            href={siteConfig.links.twitter}
            rel="noopener noreferrer"
            target="_blank"
          >
            Or message on X
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </aside>
      </section>
    </div>
  );
}
