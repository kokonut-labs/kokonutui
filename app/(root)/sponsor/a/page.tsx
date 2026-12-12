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
  SOFT,
} from "@/components/landing/home/styles";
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
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor (A, red)",
  robots: { index: false },
};

const TRAILING_PLUS = /\+$/;

const H2 = cn("font-semibold text-[22px] tracking-[-0.02em]", INK);

/**
 * Prototype A, "Red". The old banner's red comes back as the page itself:
 * a full-width red block with the headline in white, and the live line on a
 * white panel that overlaps its lower edge, as if pinned to it. The numbers
 * are set plain and large, with their "+" in red. On arrival the red wipes
 * down from the header, the words follow, and the panel rises onto the edge.
 */
export default function SponsorRed() {
  return (
    <div className="pb-28">
      <section className="sponsor-wipe bg-[#FF2D55] text-white">
        <div className="mx-auto max-w-[1080px] px-5 pt-20 pb-40 sm:px-8 md:pt-28 md:pb-48">
          <p
            className="home-enter font-medium text-[14px] text-white/80"
            style={enter(0, 160)}
          >
            One sponsor slot, open now
          </p>
          <h1
            className="home-enter mt-4 max-w-[860px] text-balance font-semibold text-[clamp(44px,8vw,92px)] leading-[0.95] tracking-[-0.05em]"
            style={enter(1, 160)}
          >
            Your product, beside every component.
          </h1>
          <p
            className="home-enter mt-6 max-w-[540px] text-pretty text-[17px] text-white/85 leading-[1.55]"
            style={enter(2, 160)}
          >
            Kokonut UI is free and open source. A few products pay for that, and
            they sit in one quiet line on every page people come here for.
          </p>
          <div
            className="home-enter mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"
            style={enter(3, 160)}
          >
            <a
              className={cn(
                "flex h-11 items-center gap-6 bg-white px-4 font-medium text-[14px] text-black hover:bg-white/85",
                EASE_COLORS,
                "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#FF2D55]"
              )}
              href={BOOK_URL}
            >
              Book the slot
              <span className="font-normal text-black/50">{PRICE} / month</span>
            </a>
            <a
              className={cn(
                "text-[14px] text-white/85 underline decoration-white/40 underline-offset-4 hover:text-white hover:decoration-white",
                EASE_COLORS,
                "outline-none focus-visible:ring-2 focus-visible:ring-white"
              )}
              href={MAILTO}
            >
              Ask a question first
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1080px] px-5 sm:px-8">
        <figure
          className={cn(
            "home-enter relative -mt-24 border md:-mt-28",
            CELL,
            LINE
          )}
          style={enter(4, 160)}
        >
          <div className="flex min-h-[180px] items-center justify-center px-5 py-12">
            <KeptFreeBy placement="sponsor-page" />
          </div>
          <figcaption className={cn("border-t px-4 py-2.5", LINE, META)}>
            The line, live. Point at a logo to see its pitch.
          </figcaption>
        </figure>

        <section className="mt-20">
          <h2 className={H2}>Who sees it</h2>
          <ul
            aria-label="Traffic"
            className={cn(
              "mt-5 grid grid-cols-2 border md:grid-cols-4",
              GRID,
              LINE
            )}
          >
            {FACTS.map((fact) => (
              <li
                className={cn("flex flex-col gap-2 px-5 pt-6 pb-5", CELL)}
                key={fact.label}
              >
                <span
                  className={cn(
                    "font-semibold text-[clamp(36px,5vw,56px)] leading-none tracking-[-0.05em]",
                    INK
                  )}
                >
                  {fact.value.replace(TRAILING_PLUS, "")}
                  <span className="text-[#FF2D55]">+</span>
                </span>
                <span className={cn("text-[14px] leading-snug", SOFT)}>
                  {fact.label}
                </span>
              </li>
            ))}
          </ul>
          <p className={cn("mt-3", META)}>{TRAFFIC_SOURCE}</p>
        </section>

        <section className="mt-20">
          <h2 className={H2}>Where it shows</h2>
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

        <section className="mt-20 grid grid-cols-1 gap-10 md:grid-cols-[1fr_300px]">
          <div>
            <h2 className={H2}>What you get</h2>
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
            <p className={cn("mt-6 text-[14px] leading-relaxed", SOFT)}>
              {FIT}
            </p>
          </div>
          <aside className={cn("flex flex-col self-start border", LINE)}>
            <div className={cn("flex flex-col gap-1 px-5 pt-5 pb-6", CELL)}>
              <span className={META}>One slot</span>
              <span
                className={cn(
                  "font-semibold text-[40px] tracking-[-0.045em]",
                  INK
                )}
              >
                {PRICE}
                <span
                  className={cn(
                    "font-normal text-[15px] tracking-normal",
                    SOFT
                  )}
                >
                  {" "}
                  / month
                </span>
              </span>
            </div>
            <a
              className={cn(
                "flex h-12 items-center justify-between bg-[#FF2D55] px-5 font-medium text-[14px] text-white hover:bg-[#E6264B]",
                EASE_COLORS,
                FOCUS
              )}
              href={BOOK_URL}
            >
              Book the slot
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </aside>
        </section>
      </div>
    </div>
  );
}
