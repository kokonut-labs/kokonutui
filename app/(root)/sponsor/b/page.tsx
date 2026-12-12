import "@/components/landing/home/home.css";
import "@/components/landing/sponsor/sponsor.css";
import type { Metadata } from "next";
import {
  CELL,
  enter,
  GRID,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import {
  FIT,
  INCLUDED,
  TRAFFIC_SOURCE,
} from "@/components/landing/sponsor/data";
import { PLACES } from "@/components/landing/sponsor/sketches";
import { TryTheLine } from "@/components/landing/sponsor/try-the-line";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor (B, try the line)",
  robots: { index: false },
};

const RED_FIGURE = "text-[#FF2D55]";

/**
 * Prototype B, "Try the line". The page is the product: the sponsor line at
 * twice its size, and two fields that put the visitor's own name and pitch
 * into the open slot, in red. The traffic is one sentence instead of a grid,
 * with the figures in red. On arrival the words come in, then the slot types
 * "Your product" with a red caret.
 */
export default function SponsorTry() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <h1
        className={cn(
          "home-enter max-w-[720px] text-balance font-semibold text-[clamp(36px,6.5vw,64px)] leading-[1] tracking-[-0.045em]",
          INK
        )}
        style={enter(0)}
      >
        See your product in the line.
      </h1>
      <p
        className={cn(
          "home-enter mt-5 max-w-[560px] text-pretty text-[17px] leading-[1.55]",
          SOFT
        )}
        style={enter(1)}
      >
        Kokonut UI is free and open source. A few products pay for that, and
        they sit in one quiet line under the homepage hero and at the end of
        every component page. Type yours in.
      </p>

      <div className="home-enter mt-10" style={enter(2)}>
        <TryTheLine />
      </div>

      <section className="mt-24">
        <p
          className={cn(
            "max-w-[820px] text-balance font-semibold text-[clamp(26px,3.6vw,40px)] leading-[1.15] tracking-[-0.035em]",
            INK
          )}
        >
          Last month <span className={RED_FIGURE}>50K+</span> developers opened{" "}
          <span className={RED_FIGURE}>750K+</span> pages of Kokonut UI. The
          line sits on <span className={RED_FIGURE}>100+</span> of them, read by
          people building React and AI apps.
        </p>
        <p className={cn("mt-4", META)}>
          {TRAFFIC_SOURCE} 2.4K+ stars on GitHub.
        </p>
      </section>

      <section className="mt-20">
        <ul
          className={cn("grid grid-cols-1 border sm:grid-cols-2", GRID, LINE)}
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

      <section className="mt-20 grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-[220px_1fr]">
        <h2 className={cn("font-semibold text-[22px] tracking-[-0.02em]", INK)}>
          What you get
        </h2>
        <div>
          <ul className={cn("border-t", LINE)}>
            {INCLUDED.map((item, index) => (
              <li
                className={cn(
                  "flex gap-4 border-b py-3 text-[15px] leading-snug",
                  LINE,
                  SOFT
                )}
                key={item}
              >
                <span className={cn("tabular-nums", RED_FIGURE)}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </ul>
          <p className={cn("mt-6 text-[14px] leading-relaxed", SOFT)}>{FIT}</p>
        </div>
      </section>
    </div>
  );
}
