import "@/components/landing/home/home.css";
import "@/components/landing/sponsor/sponsor.css";
import type { Metadata } from "next";
import {
  CELL,
  enter,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import {
  FIT,
  INCLUDED,
  TRAFFIC_SOURCE,
} from "@/components/landing/sponsor/data";
import { Placements } from "@/components/landing/sponsor/placements";
import { Ticket } from "@/components/landing/sponsor/ticket";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor (C, ticket)",
  robots: { index: false },
};

const H2 = cn("font-semibold text-[22px] tracking-[-0.02em]", INK);

/**
 * Prototype C, "Ticket". The offer is a sponsor ticket fed out of a printer
 * slot: placement and reach as line items, a perforated stub with the total,
 * the book button and a barcode, and a red stamp saying the one slot is
 * open. The headline and the live line sit beside it.
 */
export default function SponsorTicket() {
  return (
    <div className="mx-auto w-full max-w-[1080px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <div className="grid grid-cols-1 items-start gap-14 md:grid-cols-[1fr_380px] md:gap-20">
        <div className="md:pt-10">
          <h1
            className={cn(
              "home-enter text-balance font-semibold text-[clamp(38px,5.6vw,64px)] leading-[0.98] tracking-[-0.05em]",
              INK
            )}
            style={enter(0)}
          >
            One line. Every component. One slot.
          </h1>
          <p
            className={cn(
              "home-enter mt-6 max-w-[480px] text-pretty text-[17px] leading-[1.55]",
              SOFT
            )}
            style={enter(1)}
          >
            Kokonut UI is free and open source. A few products pay for that, and
            they sit in one quiet line on the pages people come here for. Your
            ticket is on the right.
          </p>
          <figure
            className={cn("home-enter mt-12 border", LINE)}
            style={enter(2)}
          >
            <div
              className={cn(
                "flex min-h-[170px] items-center justify-center px-5 py-10",
                CELL
              )}
            >
              <KeptFreeBy placement="sponsor-page" />
            </div>
            <figcaption className={cn("border-t px-4 py-2.5", LINE, META)}>
              What you are buying, live. Point at a logo to see its pitch.
            </figcaption>
          </figure>
          <ul
            className={cn("home-enter mt-10 border-t", LINE)}
            style={enter(3)}
          >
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
          <p className={cn("mt-5 text-[14px] leading-relaxed", SOFT)}>{FIT}</p>
        </div>

        <div className="md:sticky md:top-24">
          <Ticket />
          <p className={cn("-mt-6 text-balance text-center", META)}>
            {TRAFFIC_SOURCE}
          </p>
        </div>
      </div>

      <section className="mt-24">
        <h2 className={H2}>Where it shows</h2>
        <Placements className="mt-5" />
      </section>
    </div>
  );
}
