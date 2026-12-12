import "@/components/landing/home/home.css";
import "@/components/landing/sponsor/sponsor.css";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import {
  EASE_COLORS,
  enter,
  FOCUS,
  INK,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import {
  BOOK_URL,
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
  title: "Sponsor (B, try the line)",
  robots: { index: false },
};

const RED_FIGURE = "text-[#FF2D55] tabular-nums";
const H2 = cn("font-semibold text-[22px] tracking-[-0.02em]", INK);

/**
 * Prototype B, "Try the line". The page is the product: the sponsor line at
 * twice its size, and a bar that puts the visitor's own name and pitch into
 * the open slot, in red. The traffic is one sentence, with the figures in
 * red. On arrival the words come in, then the slot types "Your product".
 */
export default function SponsorTry() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-5 pt-20 pb-28 sm:px-8 md:pt-28">
      <div className="flex flex-col items-center text-center">
        <p className={cn("home-enter", META)} style={enter(0)}>
          One slot · {PRICE} / month · month to month
        </p>
        <h1
          className={cn(
            "home-enter mt-5 max-w-[760px] text-balance font-semibold text-[clamp(40px,7vw,72px)] leading-[0.98] tracking-[-0.05em]",
            INK
          )}
          style={enter(1)}
        >
          See your product in the line.
        </h1>
        <p
          className={cn(
            "home-enter mt-6 max-w-[540px] text-pretty text-[17px] leading-[1.55]",
            SOFT
          )}
          style={enter(2)}
        >
          Kokonut UI is free and open source. A few products pay for that, and
          they sit in one quiet line under the homepage hero and at the end of
          every component page. Type yours in.
        </p>
      </div>

      <div className="home-enter mt-14" style={enter(3)}>
        <TryTheLine />
      </div>

      <section className="mt-28">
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
        <h2 className={H2}>Where it shows</h2>
        <Placements className="mt-5" />
      </section>

      <section className="mt-20 grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-[220px_1fr]">
        <h2 className={H2}>What you get</h2>
        <div>
          <ul className={cn("border-t", LINE)}>
            {INCLUDED.map((item, index) => (
              <li
                className={cn(
                  "flex gap-4 border-b py-3.5 text-[15px] leading-snug",
                  LINE,
                  SOFT
                )}
                key={item}
              >
                <span className={cn(MONO, "pt-px text-[12px]", RED_FIGURE)}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </ul>
          <p className={cn("mt-6 text-[14px] leading-relaxed", SOFT)}>{FIT}</p>
        </div>
      </section>

      <section
        className={cn(
          "mt-24 flex flex-col gap-6 border-t pt-10 sm:flex-row sm:items-end sm:justify-between",
          LINE
        )}
      >
        <div>
          <p
            className={cn(
              "font-semibold text-[28px] leading-tight tracking-[-0.035em]",
              INK
            )}
          >
            One slot. Yours from the day you book.
          </p>
          <p className={cn("mt-2 text-[15px]", SOFT)}>
            {PRICE} a month, month to month. Questions first? Write to{" "}
            <a
              className={cn(
                "underline decoration-black/25 underline-offset-4 hover:text-black hover:decoration-black/60 dark:decoration-white/30 dark:hover:text-white",
                EASE_COLORS,
                FOCUS
              )}
              href={MAILTO}
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>
        <a
          className={cn(
            "flex h-11 shrink-0 items-center gap-6 bg-[#FF2D55] px-4 font-medium text-[14px] text-white hover:bg-[#E6264B]",
            EASE_COLORS,
            FOCUS
          )}
          href={BOOK_URL}
        >
          Book the slot
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </section>
    </div>
  );
}
